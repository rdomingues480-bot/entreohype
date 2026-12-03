import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { auditCaption, generateCaption } from "./love-seo.server";

const formato = z.enum(["carrossel", "reels"]);

export const writeCaption = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ formato, conteudo: z.string().min(3).max(8000), citados: z.string().max(500) }).parse(d))
  .handler(({ data }) => generateCaption(data.formato, data.conteudo, data.citados));

export const reviewCaption = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ formato, legenda: z.string().min(3).max(4000), contexto: z.string().max(8000) }).parse(d))
  .handler(({ data }) => auditCaption(data.formato, data.legenda, data.contexto));
