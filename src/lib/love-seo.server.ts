import { Output, streamText } from "ai";
import { z } from "zod";
import { createResponsesProvider } from "./ai/gateway.server";

const MODEL = "openai/gpt-6-astra";

const BASE = `Você é a Love, especialista em SEO social (Instagram, TikTok, Reels) do veículo brasileiro "Entre o Hype e a Crítica" (entretenimento e cultura pop). Escreva em português do Brasil, com a voz do veículo: opinativa, espirituosa, entre o hype e a crítica.
Regras de SEO social: o assunto principal (nome do filme, série, artista, jogo ou evento) aparece nas primeiras 125 caracteres, antes do "ver mais"; use palavras-chave que as pessoas digitam na busca; parágrafos curtos e escaneáveis; um CTA claro; 3 a 5 hashtags específicas (nada genérico como #love #instagood). Nunca invente datas, notas ou fatos que não estejam no conteúdo.`;

export const captionSchema = z.object({
  legenda: z.string(),
  palavrasChave: z.array(z.string()),
  hashtags: z.array(z.string()),
  dicas: z.array(z.string()),
});

export const auditSchema = z.object({
  nota: z.number(),
  resumo: z.string(),
  mudancas: z.array(z.object({ oQue: z.string(), porque: z.string() })),
  legendaRefeita: z.string(),
});

async function run<T>(schema: z.ZodType<T>, instructions: string, prompt: string): Promise<T> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("A Love não está configurada.");
  const { provider } = createResponsesProvider(apiKey);
  let streamError: unknown;
  const result = streamText({
    model: provider.responses(MODEL),
    instructions,
    prompt,
    output: Output.object({ schema }),
    onError: ({ error }) => { streamError = error; },
  });
  try {
    const out = await result.output;
    return out as T;
  } catch (e) {
    const err = streamError ?? e;
    const status = (err as { statusCode?: number })?.statusCode;
    console.error("love-seo", err);
    if (status === 402) throw new Error("Os créditos de IA acabaram. Adicione créditos para a Love voltar a escrever.");
    if (status === 429) throw new Error("Muitos pedidos seguidos. Tente de novo em um minuto.");
    throw new Error("A Love não conseguiu responder agora. Tente de novo.");
  }
}

export function generateCaption(formato: "carrossel" | "reels", conteudo: string, citados: string) {
  const regras = formato === "carrossel"
    ? `Formato CARROSSEL: as 2 primeiras linhas trazem o termo de busca principal + gancho; corpo em tópicos curtos que resumem/complementam os slides; CTA para SALVAR e COMPARTILHAR (métricas mais fortes do carrossel).`
    : `Formato REELS: a primeira linha repete o gancho falado nos 3 primeiros segundos (o algoritmo cruza fala e legenda); contexto em 1-2 frases para quem assiste sem som; CTA forte para COMENTAR (pergunta polêmica ou de opinião).`;
  return run(captionSchema, `${BASE}\n${regras}\n"dicas": 2 a 4 dicas curtas de publicação (ex.: texto da capa, palavra-chave no áudio, horário). Hashtags com #.`,
    `CITADOS: ${citados || "(não informado)"}\n\nCONTEÚDO DO POST:\n${conteudo}`);
}

export function auditCaption(formato: "carrossel" | "reels", legenda: string, contexto: string) {
  return run(auditSchema, `${BASE}\nAvalie a legenda do usuário para o formato ${formato.toUpperCase()}. "nota": 0 a 100 (indexabilidade na busca, força do gancho, escaneabilidade, CTA, hashtags). "resumo": uma frase de diagnóstico. "mudancas": cada problema concreto ("oQue" mudar) e "porque" (como o algoritmo/leitor reage). "legendaRefeita": a legenda reescrita mantendo a ideia, a opinião e o tom do autor, com as melhorias aplicadas.`,
    `${contexto ? `CONTEXTO DO POST:\n${contexto}\n\n` : ""}LEGENDA DO USUÁRIO:\n${legenda}`);
}
