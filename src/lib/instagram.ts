// Client-safe helpers for the Criadores (Instagram) screen.

export type Formato = "reels" | "carrossel" | "foto" | "video";

export const FORMATOS: { id: Formato; label: string }[] = [
  { id: "reels", label: "Reels" },
  { id: "carrossel", label: "Carrossel" },
  { id: "foto", label: "Foto" },
  { id: "video", label: "Vídeo" },
];

/** Maps Instagram's media_type / media_product_type to our format label. */
export function formatoFromMedia(mediaType: string, productType?: string | null): Formato {
  if (productType === "REELS") return "reels";
  if (mediaType === "CAROUSEL_ALBUM") return "carrossel";
  if (mediaType === "VIDEO") return productType === "FEED" ? "video" : "reels";
  return "foto";
}

/** Accepts "@user", "user" or an instagram.com profile link and returns the bare username, or null. */
export function normalizeUsername(input: string): string | null {
  let v = input.trim();
  if (/^https?:\/\//i.test(v) || /^(www\.)?instagram\.com\//i.test(v)) {
    try {
      const url = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
      if (!["instagram.com", "www.instagram.com"].includes(url.hostname.toLowerCase())) return null;
      const parts = url.pathname.split("/").filter(Boolean);
      if (parts.length !== 1 || !parts[0] || ["p", "reel", "reels", "stories", "explore", "accounts"].includes(parts[0].toLowerCase())) return null;
      v = parts[0];
    } catch { return null; }
  }
  v = v.replace(/^@+/, "").toLowerCase();
  return /^[a-z0-9._]{1,30}$/.test(v) ? v : null;
}

export function compactNumber(n: number | null | undefined) {
  if (n == null) return "—";
  return new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

// ---- Referências por link e coletor externo ----

export type PostLink = { shortcode: string; kind: "p" | "reel"; username: string | null; permalink: string };

/** Reads a link to an Instagram post or Reel. Profile links and other sites return null. */
export function parsePostLink(input: string): PostLink | null {
  const v = input.trim();
  let url: URL;
  try { url = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`); } catch { return null; }
  if (!["instagram.com", "www.instagram.com", "m.instagram.com"].includes(url.hostname.toLowerCase())) return null;
  const parts = url.pathname.split("/").filter(Boolean);
  const i = parts.findIndex((p) => ["p", "reel", "reels", "tv"].includes(p.toLowerCase()));
  const code = parts[i + 1];
  if (i < 0 || i > 1 || !code || !/^[A-Za-z0-9_-]{5,60}$/.test(code)) return null;
  const kind = parts[i]?.toLowerCase() === "p" ? "p" : "reel";
  return { shortcode: code, kind, username: i === 1 ? normalizeUsername(parts[0] ?? "") : null, permalink: `https://www.instagram.com/${kind}/${code}/` };
}

const SHORTCODE_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

/** Instagram post codes carry the publication time; null when the code does not decode to a plausible date. */
export function shortcodeDate(code: string): Date | null {
  let id = BigInt(0);
  for (const ch of code.slice(0, 11)) {
    const n = SHORTCODE_ALPHABET.indexOf(ch);
    if (n < 0) return null;
    id = id * BigInt(64) + BigInt(n);
  }
  const ms = Number(id >> BigInt(23)) + 1314220021721;
  return ms > Date.UTC(2010, 9, 1) && ms < Date.now() + 86_400_000 ? new Date(ms) : null;
}

export type ExternalPost = {
  username: string;
  link: string;
  caption?: string | null | undefined;
  formato?: string | null | undefined;
  preview_url?: string | null | undefined;
  like_count?: number | null | undefined;
  comments_count?: number | null | undefined;
  posted_at?: string | null | undefined;
};

/** Row for a post that arrived from outside Meta (pasted link or external collector), keyed by its post code. */
export function externalPostToRow(creatorId: string, p: ExternalPost) {
  const link = parsePostLink(p.link);
  if (!link) return null;
  const formato: Formato = FORMATOS.find((f) => f.id === p.formato)?.id ?? (link.kind === "reel" ? "reels" : "foto");
  const given = p.posted_at ? new Date(p.posted_at) : null;
  const posted = given && !Number.isNaN(given.getTime()) ? given : (shortcodeDate(link.shortcode) ?? new Date());
  const count = (n: number | null | undefined) => (typeof n === "number" && Number.isFinite(n) && n >= 0 ? Math.trunc(n) : null);
  return {
    creator_id: creatorId,
    ig_media_id: `sc:${link.shortcode}`,
    permalink: link.permalink,
    media_type: formato === "reels" || formato === "video" ? "VIDEO" : formato === "carrossel" ? "CAROUSEL_ALBUM" : "IMAGE",
    media_product_type: formato === "reels" ? "REELS" : "FEED",
    formato,
    caption: p.caption?.trim() || null,
    preview_url: p.preview_url && /^https:\/\//i.test(p.preview_url) ? p.preview_url : null,
    like_count: count(p.like_count),
    comments_count: count(p.comments_count),
    posted_at: posted.toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export type LoveReading = { gancho: string; estrutura: string[]; formato: string; porQueFunciona: string; comoAdaptar: string[] };
export type PostAnalysis = { observacoes?: string; love?: LoveReading; analisadoEm?: string };

/** Safe reader for the stored analysis JSON. */
export function readAnalysis(value: unknown): PostAnalysis | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  const out: PostAnalysis = {};
  if (typeof v["observacoes"] === "string" && v["observacoes"]) out.observacoes = v["observacoes"];
  if (typeof v["analisadoEm"] === "string") out.analisadoEm = v["analisadoEm"];
  const l = v["love"];
  if (l && typeof l === "object" && !Array.isArray(l)) {
    const r = l as Record<string, unknown>;
    const text = (k: string) => (typeof r[k] === "string" ? (r[k] as string) : "");
    const list = (k: string) => (Array.isArray(r[k]) ? (r[k] as unknown[]).filter((x): x is string => typeof x === "string") : []);
    if (text("gancho")) out.love = { gancho: text("gancho"), estrutura: list("estrutura"), formato: text("formato"), porQueFunciona: text("porQueFunciona"), comoAdaptar: list("comoAdaptar") };
  }
  return out.love || out.observacoes ? out : null;
}
