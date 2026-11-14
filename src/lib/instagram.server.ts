// Instagram Graph API (Business Discovery) — server only.
import { formatoFromMedia } from "./instagram";

const GRAPH = "https://graph.facebook.com/v26.0";

export class GraphError extends Error {
  constructor(public code: number, message: string, public subcode?: number) {
    super(message);
  }
  get isToken() { return this.code === 190 || this.code === 102; }
  get isRateLimit() { return [4, 17, 32, 613].includes(this.code); }
  get isPermission() { return this.code === 10 || (this.code >= 200 && this.code < 300); }
}

async function graph<T>(path: string, params: Record<string, string>): Promise<T> {
  const url = new URL(GRAPH + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url);
  const body = (await res.json().catch(() => ({}))) as { error?: { code?: number; message?: string; error_subcode?: number } };
  if (!res.ok || body.error) {
    const e = body.error ?? {};
    console.error(`Instagram Graph error [${res.status}]: ${JSON.stringify(e)}`);
    throw new GraphError(e.code ?? res.status, e.message ?? `HTTP ${res.status}`, e.error_subcode);
  }
  return body as T;
}

/** Portuguese message for the screen. */
export function friendlyGraphError(e: unknown): string {
  if (e instanceof GraphError) {
    if (e.isToken) return "O acesso ao Instagram expirou ou é inválido. Gere uma nova chave e conecte de novo.";
    if (e.isRateLimit) return "O Instagram pediu uma pausa (limite de consultas). Tente de novo em alguns minutos.";
    if (e.isPermission) return "Faltam permissões na chave. Marque instagram_basic, instagram_manage_insights, pages_show_list, pages_read_engagement e business_management.";
    if (e.code === 110 || e.code === 100) return "Perfil não encontrado. Ele precisa ser uma conta profissional (Comercial ou Criador de conteúdo) e pública.";
    return `Instagram respondeu: ${e.message}`;
  }
  return e instanceof Error ? e.message : String(e);
}

type Page = { id: string; name: string; access_token: string; instagram_business_account?: { id: string; username?: string } };

/** Validates a Facebook user token, finds the Page with a linked Instagram professional account and returns a Page token. */
export async function resolveConnection(userToken: string) {
  const pages = await graph<{ data: Page[] }>("/me/accounts", {
    fields: "id,name,access_token,instagram_business_account{id,username}",
    limit: "100",
    access_token: userToken,
  });
  const page = pages.data.find((p) => p.instagram_business_account?.id);
  if (!page) {
    throw new Error(
      pages.data.length
        ? "Achei sua(s) Página(s) do Facebook, mas nenhuma tem um Instagram profissional ligado. Ligue o Instagram à Página e tente de novo."
        : "Essa chave não enxerga nenhuma Página do Facebook. Ao gerar a chave, selecione a Página e o Instagram quando o Facebook perguntar.",
    );
  }
  const ig = page.instagram_business_account!;
  let expiresAt: string | null = null;
  try {
    const dbg = await graph<{ data: { expires_at?: number } }>("/debug_token", { input_token: page.access_token, access_token: userToken });
    const exp = dbg.data.expires_at ?? 0;
    expiresAt = exp > 0 ? new Date(exp * 1000).toISOString() : null;
  } catch {
    /* debug is best-effort */
  }
  return { igUserId: ig.id, igUsername: ig.username ?? null, pageId: page.id, pageName: page.name, pageToken: page.access_token, expiresAt };
}

type Media = {
  id: string;
  caption?: string;
  media_type: string;
  media_product_type?: string;
  media_url?: string;
  permalink?: string;
  timestamp: string;
  like_count?: number;
  comments_count?: number;
  children?: { data: { media_type: string; media_url?: string }[] };
};
type Discovery = {
  business_discovery: {
    id: string;
    username: string;
    name?: string;
    biography?: string;
    profile_picture_url?: string;
    followers_count?: number;
    media_count?: number;
    media?: { data: Media[] };
  };
};

const PROFILE = "username,name,biography,profile_picture_url,followers_count,media_count";
const FULL_MEDIA = "id,caption,media_type,media_product_type,media_url,permalink,timestamp,like_count,comments_count,children{media_type,media_url}";
const BASIC_MEDIA = "id,caption,media_type,media_url,permalink,timestamp,like_count,comments_count";

/** Reads a public professional account by username through our own IG account. */
export async function discover(conn: { ig_user_id: string; page_token: string }, username: string, limit = 24) {
  const run = (mediaFields: string) =>
    graph<Discovery>(`/${conn.ig_user_id}`, {
      fields: `business_discovery.username(${username}){${PROFILE},media.limit(${limit}){${mediaFields}}}`,
      access_token: conn.page_token,
    });
  try {
    return (await run(FULL_MEDIA)).business_discovery;
  } catch (e) {
    // Some accounts reject optional fields with #100; retry with the basic set.
    if (e instanceof GraphError && e.code === 100) return (await run(BASIC_MEDIA)).business_discovery;
    throw e;
  }
}

export function mediaToRow(creatorId: string, m: Media) {
  const firstImage = m.children?.data.find((c) => c.media_type === "IMAGE" && c.media_url)?.media_url;
  const preview = m.media_type === "IMAGE" ? m.media_url : m.media_type === "CAROUSEL_ALBUM" ? (firstImage ?? m.media_url) : null;
  return {
    creator_id: creatorId,
    ig_media_id: m.id,
    permalink: m.permalink ?? null,
    media_type: m.media_type,
    media_product_type: m.media_product_type ?? null,
    formato: formatoFromMedia(m.media_type, m.media_product_type),
    caption: m.caption ?? null,
    media_url: m.media_url ?? null,
    preview_url: preview ?? null,
    like_count: m.like_count ?? null,
    comments_count: m.comments_count ?? null,
    posted_at: m.timestamp,
    updated_at: new Date().toISOString(),
  };
}

async function admin() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin;
}

export async function getConnection() {
  const db = await admin();
  const { data } = await db.from("instagram_connection").select("*").eq("id", 1).maybeSingle();
  return data;
}

/** Fetches one creator profile + latest posts and stores them. */
export async function syncOneCreator(creator: { id: string; username: string }, conn: { ig_user_id: string; page_token: string }) {
  const db = await admin();
  const d = await discover(conn, creator.username);
  await db
    .from("creators")
    .update({
      name: d.name ?? null,
      biography: d.biography ?? null,
      profile_picture_url: d.profile_picture_url ?? null,
      followers_count: d.followers_count ?? null,
      media_count: d.media_count ?? null,
      last_synced_at: new Date().toISOString(),
      last_error: null,
    })
    .eq("id", creator.id);
  const rows = (d.media?.data ?? []).map((m) => mediaToRow(creator.id, m));
  if (rows.length) {
    const { error } = await db.from("creator_posts").upsert(rows, { onConflict: "ig_media_id" });
    if (error) throw new Error(error.message);
  }
  return rows.length;
}

/** Syncs every active creator. Single-flight via the job_runs "instagram" lock; a token error pauses it. */
export async function syncCreators() {
  const db = await admin();
  const conn = await getConnection();
  if (!conn) return { skipped: "not_connected" };

  const now = new Date();
  const { data: locked } = await db
    .from("job_runs")
    .update({ locked_until: new Date(now.getTime() + 5 * 60_000).toISOString() })
    .eq("job", "instagram")
    .is("paused_reason", null)
    .or(`locked_until.is.null,locked_until.lt.${now.toISOString()}`)
    .select("job");
  if (!locked?.length) return { skipped: "locked_or_paused" };

  const results: Record<string, number | string> = {};
  let paused: string | null = null;
  try {
    const { data: creators } = await db.from("creators").select("id,username").eq("active", true).order("last_synced_at", { ascending: true, nullsFirst: true }).limit(40);
    for (const c of creators ?? []) {
      try {
        results[c.username] = await syncOneCreator(c, conn);
      } catch (e) {
        const msg = friendlyGraphError(e);
        results[c.username] = `erro: ${msg}`;
        await db.from("creators").update({ last_error: msg }).eq("id", c.id);
        if (e instanceof GraphError && e.isToken) { paused = msg; break; }
        if (e instanceof GraphError && e.isRateLimit) break;
      }
    }
  } finally {
    await db
      .from("job_runs")
      .update({ locked_until: null, last_run_at: new Date().toISOString(), last_result: results, ...(paused ? { paused_reason: paused } : {}) })
      .eq("job", "instagram");
  }
  return results;
}
