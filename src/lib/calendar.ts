// Client-safe helpers for the editorial schedule (Google Agenda).

export type Editoria = "cinema" | "musica" | "moda" | "games" | "eventos" | "feriado" | "geral";

/** Editorias Love can pick (holiday dates come from the holiday calendar). */
export const LOVE_EDITORIAS = ["cinema", "musica", "moda", "games", "eventos", "geral"] as const;

export type CalendarEventDTO = {
  id: string;
  calendarId: string;
  calendarName: string;
  isHolidayCalendar: boolean;
  title: string;
  description: string | null;
  location: string | null;
  link: string | null;
  allDay: boolean;
  /** All-day: YYYY-MM-DD (inclusive). Timed: ISO dateTime with offset. */
  start: string;
  /** All-day: YYYY-MM-DD (exclusive, as Google sends it). Timed: ISO dateTime. */
  end: string;
  editoriaTag: string | null;
};

export const EDITORIAS: { id: Editoria; label: string }[] = [
  { id: "cinema", label: "Cinema & Séries" },
  { id: "musica", label: "Música" },
  { id: "moda", label: "Moda" },
  { id: "games", label: "Games & Geek" },
  { id: "eventos", label: "Eventos & Cultura Pop" },
  { id: "feriado", label: "Datas" },
  { id: "geral", label: "Geral" },
];

const KEYWORDS: [Exclude<Editoria, "feriado" | "geral">, string[]][] = [
  ["moda", ["moda", "desfile", "fashion", "met gala", "semana de moda", "colecao", "spfw", "look", "passarela"]],
  ["musica", ["musica", "show", "album", "single", "clipe", "turne", "tour", "festival de musica", "lollapalooza", "rock in rio", "grammy", "vma", "cantor", "cantora", "banda", "kpop", "k-pop", "ep", "playlist", "deluxe", "lancamento do album", "feat", "the town", "primavera sound"]],
  ["games", ["game", "games", "jogo", "jogos", "gta", "playstation", "ps5", "xbox", "nintendo", "switch 2", "steam", "gamescom", "bgs", "brasil game show", "the game awards", "esports", "e-sports", "dlc", "rockstar", "minecraft", "fortnite", "pokemon", "zelda", "mario", "gameplay"]],
  ["cinema", ["estreia", "filme", "serie", "series", "trailer", "cinema", "oscar", "temporada", "netflix", "prime video", "disney", "hbo", "max", "globoplay", "emmy", "globo de ouro", "golden globe", "cannes", "bilheteria", "anime", "episodio"]],
  ["eventos", ["ccxp", "f1", "formula 1", "grande premio", "gp", "house", "ativacao", "convencao", "feira", "bienal", "comic con", "anime friends", "evento", "pop up", "pop-up", "meet", "experiencia", "parada"]],
];

function normalize(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** Decide the editoria of a calendar event. An explicit tag wins; then holiday calendars; then keywords. */
/** Order: explicit tag, holiday calendar, Love's AI reading, then keywords. */
export function classifyEditoria(input: {
  title: string;
  description?: string | null;
  editoriaTag?: string | null;
  isHolidayCalendar?: boolean;
  aiEditoria?: string | null;
}): Editoria {
  const tag = input.editoriaTag as Editoria | null | undefined;
  if (tag && EDITORIAS.some((e) => e.id === tag)) return tag;
  if (input.isHolidayCalendar) return "feriado";
  const ai = input.aiEditoria as Editoria | null | undefined;
  if (ai && (LOVE_EDITORIAS as readonly string[]).includes(ai)) return ai;
  const text = ` ${normalize(`${input.title} ${input.description ?? ""}`).replace(/[^a-z0-9-]+/g, " ")} `;
  // Episode codes like "3x01" or "S02E05" mean a series.
  if (/ (\d{1,2}x\d{1,3}|s\d{1,2}e\d{1,3}) /.test(text)) return "cinema";
  for (const [editoria, words] of KEYWORDS) {
    if (words.some((w) => text.includes(` ${w} `))) return editoria;
  }
  return "geral";
}

/** Text that identifies what an event is about; same text = same Love analysis (recurring events share it). */
export function insightText(title: string, description?: string | null) {
  const desc = (description ?? "").replace(/<[^>]+>/g, " ");
  return normalize(`${title}\n${desc}`).replace(/\s+/g, " ").trim().slice(0, 400);
}

/** Local YYYY-MM-DD for a Date. */
export function toKey(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Parse YYYY-MM-DD as a local calendar date (no timezone shift). */
export function fromKey(key: string) {
  const [y = 1970, m = 1, d = 1] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, n: number) {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  r.setDate(r.getDate() + n);
  return r;
}

/** Calendar days an event covers. All-day end is exclusive; timed events count on their start day. */
export function eventDayKeys(ev: Pick<CalendarEventDTO, "allDay" | "start" | "end">): string[] {
  if (!ev.allDay) return [toKey(new Date(ev.start))];
  const keys: string[] = [];
  const last = ev.end > ev.start ? ev.end : toKey(addDays(fromKey(ev.start), 1));
  for (let d = fromKey(ev.start); toKey(d) < last; d = addDays(d, 1)) {
    keys.push(toKey(d));
    if (keys.length > 366) break;
  }
  return keys;
}

export type View = "dia" | "semana" | "mes";

/** Visible range for a view, as local dates [start, endExclusive). Weeks start on Sunday. */
export function viewRange(view: View, anchor: Date): { start: Date; end: Date } {
  const a = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate());
  if (view === "dia") return { start: a, end: addDays(a, 1) };
  if (view === "semana") {
    const start = addDays(a, -a.getDay());
    return { start, end: addDays(start, 7) };
  }
  const first = new Date(a.getFullYear(), a.getMonth(), 1);
  const start = addDays(first, -first.getDay());
  return { start, end: addDays(start, 42) };
}

export function shiftAnchor(view: View, anchor: Date, dir: 1 | -1) {
  if (view === "dia") return addDays(anchor, dir);
  if (view === "semana") return addDays(anchor, 7 * dir);
  return new Date(anchor.getFullYear(), anchor.getMonth() + dir, 1);
}
