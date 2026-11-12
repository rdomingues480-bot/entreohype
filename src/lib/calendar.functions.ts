import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getCalendarEvents = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ timeMin: z.string().datetime({ offset: true }), timeMax: z.string().datetime({ offset: true }) }).parse(input),
  )
  .handler(async ({ data }) => {
    const { listEvents } = await import("./calendar.server");
    try {
      return { events: await listEvents(data.timeMin, data.timeMax), error: null as string | null };
    } catch (e) {
      return { events: [], error: e instanceof Error ? e.message : "Erro ao ler a Google Agenda." };
    }
  });

const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const createCalendarEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        title: z.string().trim().min(1).max(200),
        description: z.string().max(4000).optional(),
        editoria: z.enum(["cinema", "musica", "moda", "games", "eventos", "feriado", "geral"]),
        allDay: z.boolean(),
        date: dateKey,
        endDate: dateKey,
        startDateTime: z.string().datetime({ offset: true }).optional(),
        endDateTime: z.string().datetime({ offset: true }).optional(),
        timeZone: z.string().min(1).max(64),
      })
      .refine((v) => v.allDay || (v.startDateTime && v.endDateTime), "Horário obrigatório")
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { createEvent } = await import("./calendar.server");
    return createEvent(data);
  });
