import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { classifyEditoria, insightText } from "@/lib/calendar";

const Pauta = z.object({
  id: z.string(),
  titulo: z.string(),
  agenda: z.string(),
  local: z.string().nullable(),
  diaInteiro: z.boolean(),
  // All-day: YYYY-MM-DD (end exclusive). Timed: ISO dateTime with offset.
  inicio: z.string(),
  fim: z.string(),
  editoria: z.string(),
  contexto: z.string().nullable(),
});

// Editorial schedule from Google Agenda for the phone. It only reads Love's cached reading
// (event_insights); new analyses stay on the site, so opening the phone app never spends AI credits.
export const Route = createFileRoute("/api/public/pautas")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listPautas",
        input: z.object({ de: z.iso.datetime({ offset: true }), ate: z.iso.datetime({ offset: true }) }),
        output: z.object({ pautas: z.array(Pauta), erro: z.string().nullable() }),
        handler: async ({ input, supabase, userId }) => {
          // The agenda is read with the owner's Google connection, not through row-level rules, so check the team here.
          const { data: isTeam } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
          if (isTeam !== true) throw apiError(403, "Esta conta não faz parte da equipe.");
          const { listEvents } = await import("@/lib/calendar.server");
          const { sha256 } = await import("@/lib/love-agenda.server");
          let events;
          try {
            events = await listEvents(input.de, input.ate);
          } catch (e) {
            console.error("listPautas", e);
            return { pautas: [], erro: "Não foi possível ler a Google Agenda agora." };
          }
          const sigs = await Promise.all(events.map((e) => sha256(insightText(e.title, e.description))));
          const known = new Map<string, { editoria: string; contexto: string | null }>();
          const unique = [...new Set(sigs)];
          for (let i = 0; i < unique.length; i += 80) {
            const { data, error } = await supabase
              .from("event_insights")
              .select("signature, editoria, contexto")
              .in("signature", unique.slice(i, i + 80));
            if (error) throw error;
            for (const r of data) known.set(r.signature, { editoria: r.editoria, contexto: r.contexto });
          }
          const pautas = events.map((e, i) => {
            const ins = known.get(sigs[i] ?? "");
            return {
              id: `${e.calendarId}:${e.id}`,
              titulo: e.title,
              agenda: e.calendarName,
              local: e.location,
              diaInteiro: e.allDay,
              inicio: e.start,
              fim: e.end,
              editoria: classifyEditoria({ ...e, aiEditoria: ins?.editoria ?? null }),
              contexto: ins?.contexto ?? null,
            };
          });
          return { pautas, erro: null };
        },
      }),
    ),
  },
});
