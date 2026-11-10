import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { refreshNews } from "@/lib/news.functions";

export const Route = createFileRoute("/_authenticated/newsletter")({
  head: () => ({
    meta: [
      { title: "Newsletter — Entre o Hype e a Crítica" },
      { name: "description", content: "Notícias de cinema, música e moda atualizadas automaticamente." },
      { property: "og:title", content: "Newsletter — Entre o Hype e a Crítica" },
      { property: "og:description", content: "Notícias de cultura pop atualizadas automaticamente." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Newsletter,
});

const EDITORIA_STYLE: Record<string, string> = {
  musica: "bg-magenta text-primary-foreground",
  cinema: "bg-primary text-primary-foreground",
  moda: "bg-amarelo text-secondary-foreground",
};

function Newsletter() {
  const qc = useQueryClient();
  const refresh = useServerFn(refreshNews);
  const [source, setSource] = useState<string>("all");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);

  const sources = useQuery({
    queryKey: ["sources"],
    queryFn: async () => (await supabase.from("sources").select("id,slug,name,editoria").order("name")).data ?? [],
  });
  const articles = useQuery({
    queryKey: ["articles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("articles")
        .select("id,url,title,summary,image_url,published_at,source_id")
        .order("published_at", { ascending: false })
        .limit(400);
      if (error) throw error;
      return data;
    },
    refetchInterval: 5 * 60_000,
  });

  const byId = useMemo(() => new Map((sources.data ?? []).map((s) => [s.id, s])), [sources.data]);
  const groups = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = (articles.data ?? []).filter(
      (a) => (source === "all" || a.source_id === source) && (!term || a.title.toLowerCase().includes(term) || a.summary?.toLowerCase().includes(term)),
    );
    const map = new Map<string, typeof list>();
    for (const a of list) {
      const day = new Date(a.published_at).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" });
      map.set(day, [...(map.get(day) ?? []), a]);
    }
    return [...map.entries()];
  }, [articles.data, source, q]);

  async function doRefresh() {
    setBusy(true);
    try {
      await refresh();
      await qc.invalidateQueries({ queryKey: ["articles"] });
      toast.success("Newsletter atualizada!");
    } catch {
      toast.error("Não foi possível atualizar agora.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl text-primary sm:text-5xl">Newsletter</h1>
          <p className="mt-1 text-muted-foreground">Atualiza sozinha a cada 30 minutos.</p>
        </div>
        <button onClick={doRefresh} disabled={busy} className="flex items-center gap-2 rounded-full bg-secondary px-4 py-2 font-bold text-secondary-foreground disabled:opacity-60">
          <RefreshCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} /> Atualizar agora
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar notícia..." className="w-full rounded-full border bg-background py-2.5 pl-9 pr-4 outline-none focus:ring-2 focus:ring-ring" />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[{ id: "all", name: "Todos" }, ...(sources.data ?? [])].map((s) => (
            <button key={s.id} onClick={() => setSource(s.id)} className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium ${source === s.id ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-accent"}`}>
              {s.name}
            </button>
          ))}
        </div>
      </div>

      {articles.isLoading && <p className="text-muted-foreground">Carregando...</p>}
      {!articles.isLoading && groups.length === 0 && (
        <div className="rounded-3xl bg-accent p-10 text-center">
          <p className="text-muted-foreground">Nenhuma notícia ainda. Clique em “Atualizar agora”.</p>
        </div>
      )}

      {groups.map(([day, list]) => (
        <section key={day}>
          <h2 className="sticky top-[68px] z-10 mb-3 bg-background/95 py-2 text-2xl capitalize text-foreground">{day}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((a) => {
              const s = byId.get(a.source_id);
              return (
                <a key={a.id} href={a.url} target="_blank" rel="noreferrer" className="group overflow-hidden rounded-2xl border bg-card transition-shadow hover:shadow-lg">
                  {a.image_url ? (
                    <img src={a.image_url} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                  ) : (
                    <div className="aspect-video w-full bg-gradient-to-br from-primary to-secondary" />
                  )}
                  <div className="space-y-2 p-4">
                    <div className="flex items-center gap-2 text-xs">
                      <span className={`rounded-full px-2 py-0.5 font-bold ${EDITORIA_STYLE[s?.editoria ?? "cinema"]}`}>{s?.name}</span>
                      <span className="text-muted-foreground">{new Date(a.published_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span>
                    </div>
                    <h3 className="font-sans text-base font-bold leading-snug group-hover:text-primary">{a.title}</h3>
                    {a.summary && <p className="line-clamp-2 text-sm text-muted-foreground">{a.summary}</p>}
                  </div>
                </a>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
