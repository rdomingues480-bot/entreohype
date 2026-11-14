import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type WebPhoto = { url: string; thumb: string; title: string; credit: string | null };

// Free, keyless source for musicians, shows and events that TMDB doesn't cover.
async function commons(q: string): Promise<WebPhoto[]> {
  const u = new URL("https://commons.wikimedia.org/w/api.php");
  Object.entries({
    action: "query", format: "json", generator: "search", gsrsearch: `${q} filetype:bitmap`, gsrnamespace: "6",
    gsrlimit: "18", prop: "imageinfo", iiprop: "url|extmetadata|size", iiurlwidth: "400", origin: "*",
  }).forEach(([k, v]) => u.searchParams.set(k, v));
  const res = await fetch(u, { headers: { "User-Agent": "EntreOHypeStudio/1.0 (entreohype@gmail.com)" } });
  if (!res.ok) throw new Error(`Commons ${res.status}`);
  const json = (await res.json()) as { query?: { pages?: Record<string, { title: string; index?: number; imageinfo?: { url: string; thumburl?: string; width: number; extmetadata?: { Artist?: { value: string } } }[] }> } };
  const pages = Object.values(json.query?.pages ?? {}).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  return pages.flatMap((p) => {
    const info = p.imageinfo?.[0];
    if (!info || info.width < 500) return [];
    const artist = info.extmetadata?.Artist?.value?.replace(/<[^>]+>/g, "").trim() || null;
    const full = info.width > 2000 ? info.url.replace("/commons/", "/commons/thumb/") + `/2000px-${info.url.split("/").pop()}` : info.url;
    return [{ url: full, thumb: info.thumburl ?? info.url, title: p.title.replace(/^File:/, "").replace(/\.[a-z]+$/i, ""), credit: artist }];
  });
}

export const searchWebPhotos = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ queries: z.array(z.string().trim().min(1).max(120)).min(1).max(6) }).parse(input))
  .handler(async ({ data }) => {
    try {
      const groups = await Promise.all(data.queries.map(async (q) => ({ query: q, photos: await commons(q) })));
      return { groups, error: null as string | null };
    } catch (e) {
      console.error("web photos:", e);
      return { groups: [] as { query: string; photos: WebPhoto[] }[], error: "Não foi possível buscar fotos na web agora." };
    }
  });
