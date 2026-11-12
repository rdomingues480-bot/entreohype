import { APICallError, Output, streamText } from "ai";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { insightText, LOVE_EDITORIAS } from "./calendar";
import { createGoogleSearchProvider, createResponsesProvider } from "./ai/gateway.server";

const CLASSIFY_MODEL = "openai/gpt-6-astra";
const SEARCH_MODEL = "google/gemini-3.8-flash";
/** New events Love studies per request; the page asks again for the rest. */
const MAX_NEW_PER_CALL = 20;
const PAUSE_JOB = "love-agenda";

export type LoveItem = { key: string; title: string; description: string | null; calendarName: string; date: string };
export type LoveInsight = { editoria: string; contexto: string | null; pesquisado: boolean };
export type LoveResult = { insights: Record<string, LoveInsight>; pending: number; error: string | null; paused: boolean };

type Db = SupabaseClient<Database>;
type Pending = LoveItem & { sig: string; ref: string };

const STOP = new Set(["the", "and", "dos", "das", "com", "para", "por", "uma", "que", "nos", "nas", "seu", "sua", "estreia", "show", "dia", "evento", "temporada", "episodio", "lancamento", "novo", "nova"]);

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function norm(t: string) {
  return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function errorStatus(e: unknown): number | null {
  const err = (e as { lastError?: unknown })?.lastError ?? e;
  if (APICallError.isInstance(err)) return err.statusCode ?? null;
  return null;
}

function errorMessage(e: unknown) {
  const err = (e as { lastError?: unknown })?.lastError ?? e;
  if (APICallError.isInstance(err)) {
    try {
      const body = JSON.parse(err.responseBody ?? "{}") as { message?: string; error?: { message?: string } };
      return body.message ?? body.error?.message ?? err.message;
    } catch {
      return err.message;
    }
  }
  return e instanceof Error ? e.message : String(e);
}

/** Recent headlines from the newsletter that mention the event, so Love can connect it to current news. */
async function newsHints(supabase: Db, items: Pending[]) {
  const since = new Date(Date.now() - 21 * 86_400_000).toISOString();
  const { data } = await supabase.from("articles").select("title").gte("published_at", since).order("published_at", { ascending: false }).limit(500);
  const titles = (data ?? []).map((a) => ({ raw: a.title, n: ` ${norm(a.title).replace(/[^a-z0-9]+/g, " ")} ` }));
  const hints = new Map<string, string[]>();
  for (const it of items) {
    const tokens = [...new Set(norm(it.title).replace(/[^a-z0-9]+/g, " ").split(" ").filter((w) => w.length >= 3 && !STOP.has(w)))];
    if (!tokens.length) continue;
    const need = tokens.length <= 2 ? tokens.length : 2;
    const hits = titles.filter((t) => tokens.filter((w) => t.n.includes(` ${w} `)).length >= need).slice(0, 2).map((t) => t.raw);
    if (hits.length) hints.set(it.ref, hits);
  }
  return hints;
}

function describe(items: Pending[], hints: Map<string, string[]>) {
  return items
    .map((it) => {
      const lines = [`[${it.ref}] "${it.title}" — ${it.date} — agenda: ${it.calendarName}`];
      if (it.description) lines.push(`  notas: ${it.description.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 300)}`);
      for (const h of hints.get(it.ref) ?? []) lines.push(`  manchete recente: ${h}`);
      return lines.join("\n");
    })
    .join("\n");
}

const schema = z.object({
  itens: z.array(
    z.object({
      id: z.string(),
      editoria: z.enum(LOVE_EDITORIAS),
      contexto: z.string(),
      confianca: z.enum(["alta", "baixa"]),
    }),
  ),
});

export async function classify(apiKey: string, items: Pending[], hints: Map<string, string[]>, research: string | null, today: string) {
  const { provider } = createResponsesProvider(apiKey);
  let streamError: unknown;
  const result = streamText({
    model: provider.responses(CLASSIFY_MODEL),
    instructions: `Você é a Love, editora de pauta do veículo brasileiro "Entre o Hype e a Crítica" (entretenimento e cultura pop). Hoje é ${today}.
Para cada compromisso da agenda editorial, identifique do que se trata usando seu repertório de cultura pop: franquias, séries, filmes, jogos, artistas, marcas e eventos. Os títulos quase nunca trazem palavras como "série", "filme" ou "jogo" — reconheça pelo nome (ex.: "Visionquest" é série da Marvel no Disney+; "GTA 6" é o jogo da Rockstar Games; "Nubank House" é ativação de marca ligada à F1 em São Paulo).
Escolha UMA editoria por item:
- cinema: filmes, séries, streaming, TV, novelas, anime, premiações de cinema e TV
- musica: artistas, álbuns, singles, shows, turnês, festivais de música, premiações musicais
- moda: desfiles, semanas de moda, grifes, Met Gala, beleza
- games: jogos, consoles, e-sports, quadrinhos e cultura geek
- eventos: convenções e feiras (CCXP, Bienal), ativações e casas de marca, experiências, esportes como F1, grandes eventos de cultura pop sem editoria única
- geral: compromissos pessoais/administrativos ou sem ligação com entretenimento
"contexto": uma frase curta em português dizendo o que é (empresa, plataforma, franquia) — nada de inventar datas ou fatos.
"confianca": "alta" só quando você tem certeza do que é; "baixa" se não reconhece, se pode ser algo novo ou recente, ou se o nome é ambíguo.
Responda um item para cada [id] recebido, usando o mesmo id.${research ? "\nUse a pesquisa na web abaixo como fonte principal; com ela, a confiança pode ser alta." : ""}`,
    prompt: `${describe(items, hints)}${research ? `\n\nPESQUISA NA WEB:\n${research}` : ""}`,
    output: Output.object({ schema }),
    onError: ({ error }) => {
      streamError = error;
    },
    providerOptions: {
      openai: {
        forceReasoning: true,
        reasoningEffort: "low",
        reasoningSummary: "auto",
        store: false,
        include: ["reasoning.encrypted_content"],
      },
    },
  });
  try {
    return (await result.output).itens;
  } catch (e) {
    throw streamError ?? e;
  }
}

export async function research(apiKey: string, items: Pending[], today: string) {
  const { provider } = createGoogleSearchProvider(apiKey);
  let streamError: unknown;
  const result = streamText({
    model: provider(SEARCH_MODEL),
    prompt: `Hoje é ${today}. Pesquise na web cada item da agenda de um veículo brasileiro de entretenimento e cultura pop e diga o que ele é (série, filme, jogo, artista, álbum, desfile, evento, ativação de marca...), de quem é (estúdio, plataforma, marca) e por que está em pauta nessa data.
Responda uma linha por item, no formato "[id]: explicação curta com os fatos encontrados". Se não achar nada, diga "não encontrado".

${describe(items, new Map())}`,
    onError: ({ error }) => {
      streamError = error;
    },
  });
  try {
    return await result.text;
  } catch (e) {
    throw streamError ?? e;
  }
}

/** Love reads each calendar event once (cached by its text) and decides its editoria and context. */
export async function analyzeEvents(supabase: Db, items: LoveItem[], opts: { retry: boolean }): Promise<LoveResult> {
  const sigOf = new Map<string, string>();
  const bySig = new Map<string, LoveItem>();
  for (const it of items) {
    const sig = await sha256(insightText(it.title, it.description));
    sigOf.set(it.key, sig);
    if (!bySig.has(sig)) bySig.set(sig, it);
  }

  const known = new Map<string, LoveInsight>();
  const sigs = [...bySig.keys()];
  for (let i = 0; i < sigs.length; i += 80) {
    const { data, error } = await supabase.from("event_insights").select("signature, editoria, contexto, pesquisado").in("signature", sigs.slice(i, i + 80));
    if (error) throw new Error(error.message);
    for (const r of data ?? []) known.set(r.signature, { editoria: r.editoria, contexto: r.contexto, pesquisado: r.pesquisado });
  }

  const build = (pending: number, error: string | null, paused = false): LoveResult => {
    const insights: Record<string, LoveInsight> = {};
    for (const [key, sig] of sigOf) {
      const k = known.get(sig);
      if (k) insights[key] = k;
    }
    return { insights, pending, error, paused };
  };

  const missing = sigs.filter((s) => !known.has(s));
  if (!missing.length) return build(0, null);

  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) return build(missing.length, "A Love não está configurada.");

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: pause } = await supabaseAdmin.from("job_runs").select("paused_reason").eq("job", PAUSE_JOB).maybeSingle();
  if (pause?.paused_reason && !opts.retry) return build(missing.length, pause.paused_reason, true);

  const batch: Pending[] = missing.slice(0, MAX_NEW_PER_CALL).map((sig, i) => ({ ...bySig.get(sig)!, sig, ref: `e${i + 1}` }));
  const today = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" });

  try {
    const hints = await newsHints(supabase, batch);
    const first = await classify(apiKey, batch, hints, null, today);
    const answers = new Map(first.map((a) => [a.id, { ...a, pesquisado: false }]));

    const unsure = batch.filter((b) => answers.get(b.ref)?.confianca !== "alta" || answers.get(b.ref)?.editoria === "geral");
    if (unsure.length) {
      const web = await research(apiKey, unsure, today);
      const second = await classify(apiKey, unsure, hints, web, today);
      for (const a of second) answers.set(a.id, { ...a, pesquisado: true });
    }

    const rows = batch.flatMap((b) => {
      const a = answers.get(b.ref);
      if (!a) return [];
      return [{ signature: b.sig, title: b.title.slice(0, 300), editoria: a.editoria, contexto: a.contexto.slice(0, 400) || null, pesquisado: a.pesquisado, updated_at: new Date().toISOString() }];
    });
    if (rows.length) {
      const { error } = await supabase.from("event_insights").upsert(rows, { onConflict: "signature" });
      if (error) throw new Error(error.message);
      for (const r of rows) known.set(r.signature, { editoria: r.editoria, contexto: r.contexto, pesquisado: r.pesquisado });
    }
    if (pause?.paused_reason) await supabaseAdmin.from("job_runs").update({ paused_reason: null }).eq("job", PAUSE_JOB);
    return build(sigs.filter((s) => !known.has(s)).length, null);
  } catch (e) {
    const status = errorStatus(e);
    const msg = errorMessage(e);
    console.error(`Love (agenda) falhou [${status ?? "?"}]: ${msg}`);
    if (status === 402 || status === 403) {
      const reason = status === 402 ? `Créditos de IA esgotados: ${msg}` : `IA bloqueada: ${msg}`;
      await supabaseAdmin.from("job_runs").upsert({ job: PAUSE_JOB, paused_reason: reason.slice(0, 500) }, { onConflict: "job" });
      return build(missing.length, reason, true);
    }
    return build(missing.length, status === 429 ? "Muitas análises ao mesmo tempo; a Love tenta de novo em instantes." : "A Love não conseguiu analisar a agenda agora.");
  }
}
