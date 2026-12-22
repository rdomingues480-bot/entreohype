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
