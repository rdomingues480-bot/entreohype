import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

function friendly(e: unknown) {
  const m = e instanceof Error ? e.message : String(e);
  if (m === "TMDB_NOT_CONFIGURED") return "A chave do TMDB ainda não foi cadastrada.";
  if (m === "TMDB_INVALID_KEY") return "A chave do TMDB foi recusada. Confira se copiou a chave certa.";
  console.error("TMDB:", m);
  return "Não foi possível buscar fotos agora.";
}

export const searchPhotos = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ queries: z.array(z.string().trim().min(1).max(120)).min(1).max(6) }).parse(input))
  .handler(async ({ data }) => {
    const { searchMulti } = await import("./tmdb.server");
    try {
      const groups = await Promise.all(data.queries.map(async (q) => ({ query: q, results: await searchMulti(q) })));
      return { groups, error: null as string | null };
    } catch (e) {
      return { groups: [], error: friendly(e) };
    }
  });

export const getPhotos = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ kind: z.enum(["movie", "tv", "person"]), id: z.number().int().positive() }).parse(input))
  .handler(async ({ data }) => {
    const { listImages } = await import("./tmdb.server");
    try {
      return { images: await listImages(data.kind, data.id), error: null as string | null };
    } catch (e) {
      return { images: [], error: friendly(e) };
    }
  });
