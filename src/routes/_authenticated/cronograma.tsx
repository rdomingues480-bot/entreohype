import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, Globe, Plus, RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { createCalendarEvent, getCalendarEvents } from "@/lib/calendar.functions";
import { analyzeAgenda } from "@/lib/love.functions";
import {
  addDays,
  classifyEditoria,
  EDITORIAS,
  eventDayKeys,
  fromKey,
  shiftAnchor,
  toKey,
  viewRange,
  type CalendarEventDTO,
  type Editoria,
  type View,
} from "@/lib/calendar";

export const Route = createFileRoute("/_authenticated/cronograma")({
  head: () => ({
    meta: [
      { title: "Cronograma — Entre o Hype e a Crítica" },
      { name: "description", content: "Cronograma editorial do dia, da semana e do mês, direto da sua Google Agenda." },
      { property: "og:title", content: "Cronograma — Entre o Hype e a Crítica" },
      { property: "og:description", content: "Cronograma editorial do dia, da semana e do mês, direto da sua Google Agenda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Cronograma,
});

const STYLE: Record<Editoria, string> = {
  cinema: "bg-primary text-primary-foreground",
  musica: "bg-magenta text-primary-foreground",
  moda: "bg-amarelo text-secondary-foreground",
  games: "bg-tinta text-turquesa",
  eventos: "bg-turquesa text-foreground",
  feriado: "bg-accent text-accent-foreground",
  geral: "bg-muted text-foreground",
};
const DOT: Record<Editoria, string> = {
  cinema: "bg-primary",
  musica: "bg-magenta",
  moda: "bg-amarelo",
  games: "bg-tinta",
  eventos: "bg-turquesa",
  feriado: "bg-primary/40",
  geral: "bg-muted-foreground",
};
const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

type Ev = CalendarEventDTO & { editoria: Editoria; contexto: string | null; pesquisado: boolean };

const evKey = (e: CalendarEventDTO) => `${e.calendarId}|${e.id}`;
const hasValidTag = (e: CalendarEventDTO) => !!e.editoriaTag && EDITORIAS.some((x) => x.id === e.editoriaTag);

function timeLabel(ev: Ev) {
  if (ev.allDay) return "Dia todo";
  return new Date(ev.start).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function Cronograma() {
  const fetchEvents = useServerFn(getCalendarEvents);
  const [view, setView] = useState<View>("semana");
  const [anchor, setAnchor] = useState(() => new Date());
  const [filter, setFilter] = useState<Editoria | "all">("all");
  const range = useMemo(() => viewRange(view, anchor), [view, anchor]);
  const todayKey = toKey(new Date());

  const q = useQuery({
    queryKey: ["calendar", range.start.toISOString(), range.end.toISOString()],
    queryFn: () => fetchEvents({ data: { timeMin: range.start.toISOString(), timeMax: range.end.toISOString() } }),
    refetchInterval: 5 * 60_000,
  });

  // Love reads every event that has no explicit editoria and isn't a holiday.
  const analyze = useServerFn(analyzeAgenda);
  const [retryNonce, setRetryNonce] = useState(0);
  const loveItems = useMemo(
    () =>
      (q.data?.events ?? [])
        .filter((e) => !hasValidTag(e) && !e.isHolidayCalendar)
        .map((e) => ({ key: evKey(e), title: e.title.slice(0, 300), description: e.description?.slice(0, 4000) ?? null, calendarName: e.calendarName.slice(0, 200), date: e.start.slice(0, 10) })),
    [q.data],
  );
  const love = useQuery({
    queryKey: ["love-agenda", loveItems.map((i) => i.key + i.title).join("\n"), retryNonce],
    queryFn: () => analyze({ data: { items: loveItems, retry: retryNonce > 0 } }),
    enabled: loveItems.length > 0,
    staleTime: Infinity,
    placeholderData: (prev) => prev,
    refetchInterval: (query) => {
      const d = query.state.data;
      return d && d.pending > 0 && !d.error ? 1500 : false;
    },
  });

  const allEvents = useMemo<Ev[]>(
    () =>
      (q.data?.events ?? []).map((e) => {
        const ins = love.data?.insights[evKey(e)];
        return { ...e, editoria: classifyEditoria({ ...e, aiEditoria: ins?.editoria ?? null }), contexto: ins?.contexto ?? null, pesquisado: ins?.pesquisado ?? false };
      }),
    [q.data, love.data],
  );
  const events = useMemo(() => allEvents.filter((e) => filter === "all" || e.editoria === filter), [allEvents, filter]);

  const byDay = useMemo(() => {
    const map = new Map<string, Ev[]>();
    for (const ev of events) for (const k of eventDayKeys(ev)) map.set(k, [...(map.get(k) ?? []), ev]);
    for (const list of map.values()) list.sort((a, b) => (a.allDay === b.allDay ? (a.start < b.start ? -1 : 1) : a.allDay ? -1 : 1));
    return map;
  }, [events]);

  const counts = useMemo(() => {
    const c = new Map<Editoria, number>();
    const startK = toKey(view === "mes" ? new Date(anchor.getFullYear(), anchor.getMonth(), 1) : range.start);
    const endK = toKey(view === "mes" ? new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1) : range.end);
    for (const ev of allEvents) {
      if (eventDayKeys(ev).some((k) => k >= startK && k < endK)) c.set(ev.editoria, (c.get(ev.editoria) ?? 0) + 1);
    }
    return c;
  }, [allEvents, range, view, anchor]);
  const lovePending = love.data ? love.data.pending : loveItems.length;

  const title =
    view === "dia"
      ? anchor.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })
      : view === "semana"
        ? `${range.start.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })} – ${addDays(range.end, -1).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })}`
        : anchor.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl text-primary sm:text-5xl">Cronograma</h1>
          <p className="mt-1 text-muted-foreground">Conteúdos e assuntos da sua Google Agenda, por editoria.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => q.refetch()} aria-label="Atualizar agenda" className="rounded-full border p-2.5 text-muted-foreground hover:bg-accent">
            <RefreshCw className={`h-4 w-4 ${q.isFetching ? "animate-spin" : ""}`} />
          </button>
          <NewEventDialog defaultDate={view === "dia" ? toKey(anchor) : todayKey} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-full border bg-background p-1">
          {(["dia", "semana", "mes"] as View[]).map((v) => (
            <button key={v} onClick={() => setView(v)} className={`rounded-full px-4 py-1.5 text-sm font-bold capitalize ${view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"}`}>
              {v === "mes" ? "Mês" : v}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setAnchor(shiftAnchor(view, anchor, -1))} aria-label="Anterior" className="rounded-full border p-2 hover:bg-accent"><ChevronLeft className="h-4 w-4" /></button>
          <button onClick={() => setAnchor(new Date())} className="rounded-full border px-3 py-1.5 text-sm font-medium hover:bg-accent">Hoje</button>
          <button onClick={() => setAnchor(shiftAnchor(view, anchor, 1))} aria-label="Próximo" className="rounded-full border p-2 hover:bg-accent"><ChevronRight className="h-4 w-4" /></button>
          <span className="ml-2 font-display text-xl capitalize text-foreground">{title}</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button onClick={() => setFilter("all")} className={`rounded-full border px-3 py-1.5 text-sm font-medium ${filter === "all" ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"}`}>
          Todos
        </button>
        {EDITORIAS.map((e) => (
          <button key={e.id} onClick={() => setFilter(e.id)} className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium ${filter === e.id ? STYLE[e.id] + " border-transparent" : "text-muted-foreground hover:bg-accent"}`}>
            <span className={`h-2 w-2 rounded-full ${DOT[e.id]}`} />
            {e.label}
            <span className="opacity-70">{counts.get(e.id) ?? 0}</span>
          </button>
        ))}
      </div>

      {q.data?.error && (
        <div className="rounded-2xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          Não consegui ler sua Google Agenda agora. Tente de novo em instantes.
        </div>
      )}
      {q.isLoading && <p className="text-muted-foreground">Carregando agenda...</p>}
      {loveItems.length > 0 && (love.isFetching || love.data?.error) && (
        <div className={`flex flex-wrap items-center gap-3 rounded-2xl border p-3 text-sm ${love.data?.error ? "border-destructive/40 bg-destructive/5 text-destructive" : "border-magenta/30 bg-accent/40 text-foreground"}`}>
          <Sparkles className={`h-4 w-4 shrink-0 ${love.data?.error ? "" : "animate-pulse text-magenta"}`} />
          {love.data?.error && !love.isFetching ? (
            <>
              <span className="flex-1">{love.data.error}</span>
              <button onClick={() => setRetryNonce((n) => n + 1)} className="rounded-full border border-current px-3 py-1 text-xs font-bold">Tentar de novo</button>
            </>
          ) : (
            <span>
              <b>Love</b> está lendo {lovePending > 0 ? `${lovePending} compromisso${lovePending > 1 ? "s" : ""}` : "a agenda"} e pesquisando na web o que ainda não conhece...
            </span>
          )}
        </div>
      )}

      {!q.isLoading && view === "dia" && <DayList events={byDay.get(toKey(anchor)) ?? []} />}
      {!q.isLoading && view === "semana" && (
        <div className="grid gap-3 md:grid-cols-7">
          {Array.from({ length: 7 }, (_, i) => addDays(range.start, i)).map((d) => {
            const k = toKey(d);
            const list = byDay.get(k) ?? [];
            return (
              <div key={k} className={`min-h-40 rounded-2xl border p-2 ${k === todayKey ? "border-primary bg-accent/40" : "bg-card"}`}>
                <button onClick={() => { setAnchor(d); setView("dia"); }} className="mb-2 flex w-full items-baseline justify-between px-1 text-left">
                  <span className="text-xs font-bold uppercase text-muted-foreground">{WEEKDAYS[d.getDay()]}</span>
                  <span className={`font-display text-2xl ${k === todayKey ? "text-primary" : "text-foreground"}`}>{d.getDate()}</span>
                </button>
                <div className="space-y-1.5">
                  {list.map((ev) => <EventChip key={ev.calendarId + ev.id} ev={ev} showTime />)}
                  {list.length === 0 && <p className="px-1 text-xs text-muted-foreground">Livre</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {!q.isLoading && view === "mes" && (
        <div>
          <div className="grid grid-cols-7 gap-1 pb-1">
            {WEEKDAYS.map((w) => <div key={w} className="px-2 text-xs font-bold uppercase text-muted-foreground">{w}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: 42 }, (_, i) => addDays(range.start, i)).map((d) => {
              const k = toKey(d);
              const list = byDay.get(k) ?? [];
              const inMonth = d.getMonth() === anchor.getMonth();
              return (
                <button key={k} onClick={() => { setAnchor(d); setView("dia"); }} className={`min-h-24 rounded-xl border p-1.5 text-left align-top transition-colors hover:bg-accent/50 ${k === todayKey ? "border-primary" : ""} ${inMonth ? "bg-card" : "bg-muted/40 opacity-60"}`}>
                  <span className={`text-sm font-bold ${k === todayKey ? "text-primary" : "text-foreground"}`}>{d.getDate()}</span>
                  <div className="mt-1 space-y-1">
                    {list.slice(0, 3).map((ev) => (
                      <div key={ev.calendarId + ev.id} title={ev.contexto ?? undefined} className={`truncate rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${STYLE[ev.editoria]}`}>{ev.title}</div>
                    ))}
                    {list.length > 3 && <div className="px-1 text-[11px] text-muted-foreground">+{list.length - 3} mais</div>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function EventChip({ ev, showTime }: { ev: Ev; showTime?: boolean }) {
  return (
    <a href={ev.link ?? undefined} target="_blank" rel="noreferrer" title={ev.contexto ? `${ev.title} — ${ev.contexto}` : ev.title} className={`block rounded-lg px-2 py-1 text-xs font-semibold leading-tight ${STYLE[ev.editoria]}`}>
      {showTime && <span className="block text-[10px] font-medium opacity-80">{timeLabel(ev)}</span>}
      <span className="line-clamp-2">{ev.title}</span>
    </a>
  );
}

function DayList({ events }: { events: Ev[] }) {
  if (events.length === 0)
    return (
      <div className="rounded-3xl bg-accent p-10 text-center">
        <p className="text-muted-foreground">Nenhum conteúdo ou assunto marcado para este dia.</p>
      </div>
    );
  return (
    <div className="space-y-3">
      {events.map((ev) => (
        <div key={ev.calendarId + ev.id} className="flex gap-4 rounded-2xl border bg-card p-4">
          <div className="w-20 shrink-0 font-display text-lg text-primary">{timeLabel(ev)}</div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className={`rounded-full px-2 py-0.5 font-bold ${STYLE[ev.editoria]}`}>{EDITORIAS.find((e) => e.id === ev.editoria)?.label}</span>
              <span className="text-muted-foreground">{ev.calendarName}</span>
              {ev.allDay && eventDayKeys(ev).length > 1 && (
                <span className="text-muted-foreground">
                  {fromKey(ev.start).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })} – {fromKey(eventDayKeys(ev).at(-1)!).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
                </span>
              )}
            </div>
            <h3 className="font-sans text-base font-bold">{ev.title}</h3>
            {ev.contexto && (
              <p className="flex items-start gap-1.5 text-sm text-foreground">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-magenta" />
                <span>
                  <b className="text-magenta">Love:</b> {ev.contexto}
                  {ev.pesquisado && (
                    <span className="ml-2 inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <Globe className="h-3 w-3" /> pesquisado na web
                    </span>
                  )}
                </span>
              </p>
            )}
            {ev.description && <p className="line-clamp-3 whitespace-pre-line text-sm text-muted-foreground">{ev.description.replace(/<[^>]+>/g, " ")}</p>}
          </div>
          {ev.link && (
            <a href={ev.link} target="_blank" rel="noreferrer" aria-label="Abrir na Google Agenda" className="self-start rounded-full p-2 text-muted-foreground hover:bg-accent">
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>
      ))}
    </div>
  );
}

function NewEventDialog({ defaultDate }: { defaultDate: string }) {
  const qc = useQueryClient();
  const create = useServerFn(createCalendarEvent);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [allDay, setAllDay] = useState(true);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const date = String(f.get("date"));
    const time = String(f.get("time") || "10:00");
    const start = new Date(`${date}T${time}:00`);
    const end = new Date(start.getTime() + 60 * 60_000);
    setBusy(true);
    try {
      await create({
        data: {
          title: String(f.get("title")),
          description: String(f.get("description") || "") || undefined,
          editoria: String(f.get("editoria")) as Editoria,
          allDay,
          date,
          endDate: toKey(addDays(fromKey(date), 1)),
          startDateTime: allDay ? undefined : start.toISOString(),
          endDateTime: allDay ? undefined : end.toISOString(),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
      });
      toast.success("Pauta adicionada à Google Agenda!");
      setOpen(false);
      await qc.invalidateQueries({ queryKey: ["calendar"] });
    } catch {
      toast.error("Não foi possível criar a pauta.");
    } finally {
      setBusy(false);
    }
  }

  const field = "w-full rounded-xl border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-ring";
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 font-bold text-primary-foreground">
          <Plus className="h-4 w-4" /> Nova pauta
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-primary">Nova pauta na agenda</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <input name="title" required maxLength={200} placeholder="Ex.: Estreia de Duna 3" className={field} />
          <select name="editoria" defaultValue="cinema" className={field}>
            {EDITORIAS.filter((e) => e.id !== "feriado").map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
          </select>
          <div className="flex gap-2">
            <input name="date" type="date" required defaultValue={defaultDate} className={field} />
            {!allDay && <input name="time" type="time" defaultValue="10:00" className={field} />}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} /> Dia todo
          </label>
          <textarea name="description" rows={3} maxLength={4000} placeholder="Notas, links, ângulo do conteúdo..." className={field} />
          <button disabled={busy} className="w-full rounded-full bg-primary py-2.5 font-bold text-primary-foreground disabled:opacity-60">
            {busy ? "Salvando..." : "Adicionar à Google Agenda"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
