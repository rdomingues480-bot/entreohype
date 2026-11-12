import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const analyzeAgenda = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        retry: z.boolean().default(false),
        items: z
          .array(
            z.object({
              key: z.string().min(1).max(600),
              title: z.string().max(300),
              description: z.string().max(4000).nullable(),
              calendarName: z.string().max(200),
              date: z.string().max(40),
            }),
          )
          .max(500),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { analyzeEvents } = await import("./love-agenda.server");
    return analyzeEvents(context.supabase, data.items, { retry: data.retry });
  });
