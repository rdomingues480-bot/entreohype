import type { CalendarEventDTO } from "./calendar";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_calendar/calendar/v3";

function headers() {
  const lovable = process.env["LOVABLE_API_KEY"];
  const conn = process.env["GOOGLE_CALENDAR_API_KEY"];
  if (!lovable || !conn) throw new Error("Google Agenda não está conectada.");
  return { Authorization: `Bearer ${lovable}`, "X-Connection-Api-Key": conn, "Content-Type": "application/json" };
}

async function gcal<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${GATEWAY_URL}${path}`, { ...init, headers: { ...headers(), ...(init?.headers ?? {}) } });
  if (!res.ok) {
    const body = await res.text();
    console.error(`Google Agenda falhou [${res.status}]: ${body}`);
    throw new Error(`Google Agenda falhou [${res.status}]: ${body.slice(0, 300)}`);
  }
  return (await res.json()) as T;
}

type GCalendar = { id: string; summary?: string; summaryOverride?: string; selected?: boolean; primary?: boolean };
type GEvent = {
  id: string;
  status?: string;
  summary?: string;
  description?: string | undefined;
  location?: string;
  htmlLink?: string;
  start?: { date?: string; dateTime?: string };
  end?: { date?: string; dateTime?: string };
  extendedProperties?: { private?: Record<string, string> };
};

export async function listEvents(timeMin: string, timeMax: string): Promise<CalendarEventDTO[]> {
  const list = await gcal<{ items?: GCalendar[] }>("/users/me/calendarList?maxResults=50");
  const calendars = (list.items ?? []).filter((c) => c.selected !== false || c.primary);
  const results = await Promise.all(
    calendars.map(async (cal) => {
      const q = new URLSearchParams({ timeMin, timeMax, singleEvents: "true", orderBy: "startTime", maxResults: "250" });
      const data = await gcal<{ items?: GEvent[] }>(`/calendars/${encodeURIComponent(cal.id)}/events?${q}`);
      const name = cal.summaryOverride ?? cal.summary ?? "Agenda";
      const isHoliday = cal.id.includes("#holiday@");
      return (data.items ?? [])
        .filter((e) => e.status !== "cancelled" && (e.start?.date || e.start?.dateTime))
        .map<CalendarEventDTO>((e) => {
          const allDay = !!e.start?.date;
          return {
            id: e.id,
            calendarId: cal.id,
            calendarName: cal.primary ? "Minha agenda" : name,
            isHolidayCalendar: isHoliday,
            title: e.summary ?? "(sem título)",
            description: e.description ?? null,
            location: e.location ?? null,
            link: e.htmlLink ?? null,
            allDay,
            start: (allDay ? e.start?.date : e.start?.dateTime) as string,
            end: (allDay ? e.end?.date : e.end?.dateTime) ?? ((allDay ? e.start?.date : e.start?.dateTime) as string),
            editoriaTag: e.extendedProperties?.private?.["editoria"] ?? null,
          };
        });
    }),
  );
  return results.flat().sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
}

export async function createEvent(input: {
  title: string;
  description?: string | undefined;
  editoria: string;
  allDay: boolean;
  date: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD exclusive for all-day
  startDateTime?: string | undefined;
  endDateTime?: string | undefined;
  timeZone: string;
}) {
  const body = {
    summary: input.title,
    description: input.description || undefined,
    start: input.allDay ? { date: input.date } : { dateTime: input.startDateTime, timeZone: input.timeZone },
    end: input.allDay ? { date: input.endDate } : { dateTime: input.endDateTime, timeZone: input.timeZone },
    extendedProperties: { private: { editoria: input.editoria, origem: "entre-o-hype" } },
  };
  const ev = await gcal<{ id: string; htmlLink?: string }>("/calendars/primary/events", { method: "POST", body: JSON.stringify(body) });
  return { id: ev.id, link: ev.htmlLink ?? null };
}
