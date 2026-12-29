import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

const PAGE = 30;

const Noticia = z.object({
  id: z.uuid(),
  url: z.string(),
  titulo: z.string(),
  resumo: z.string().nullable(),
  imagem: z.string().nullable(),
  publicadaEm: z.iso.datetime({ offset: true }),
  fonte: z.string(),
  editoria: z.string(),
});

// Phone feed of the news the site syncs every 30 minutes; same rows, same sign-in.
export const Route = createFileRoute("/api/public/noticias")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listNoticias",
        input: z.object({
          offset: z.number().int().min(0).max(5000).optional(),
          editoria: z.string().max(40).optional(),
        }),
        output: z.object({ noticias: z.array(Noticia), proximoOffset: z.number().nullable() }),
        handler: async ({ input, supabase }) => {
          const from = input.offset ?? 0;
          let query = supabase
            .from("articles")
            .select("id, url, title, summary, image_url, published_at, sources!inner(name, editoria)")
            .order("published_at", { ascending: false })
            .order("id", { ascending: false })
            .range(from, from + PAGE - 1);
          if (input.editoria) query = query.eq("sources.editoria", input.editoria);
          const { data, error } = await query;
          if (error) throw error;
          const noticias = data.map((row) => ({
            id: row.id,
            url: row.url,
            titulo: row.title,
            resumo: row.summary,
            imagem: row.image_url,
            publicadaEm: new Date(row.published_at).toISOString(),
            fonte: row.sources.name,
            editoria: row.sources.editoria,
          }));
          return { noticias, proximoOffset: data.length === PAGE ? from + data.length : null };
        },
      }),
    ),
  },
});
