import { createFileRoute, useRouter } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Instagram, ShieldCheck, RefreshCw, ExternalLink, Users, ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { addCreator, connectInstagram, disconnectInstagram, getCreatorDashboard, getInstagramStatus, setCreatorActive, syncCreatorsNow } from "@/lib/instagram.functions";
import { compactNumber, FORMATOS, normalizeUsername, type Formato } from "@/lib/instagram";
import { EDITORIAS } from "@/lib/calendar";
import { CollectorCard, LinkForm, LoveReadingBlock } from "@/components/CreatorLinkTools";

type Filters = { page?: number; cpage?: number; creator?: string | undefined; formato?: string | undefined };
const statusOptions = () => queryOptions({ queryKey: ["instagram-status"], queryFn: () => getInstagramStatus(), staleTime: 30_000 });
function dashboardOptions(filters: Filters) {
  const page = Math.max(1, Math.min(100000, filters.page ?? 1));
  const cpage = Math.max(1, Math.min(100000, filters.cpage ?? 1));
  const creator = filters.creator && /^[0-9a-f-]{36}$/i.test(filters.creator) ? filters.creator : undefined;
  const formato = FORMATOS.some((f) => f.id === filters.formato) ? filters.formato as Formato : undefined;
  const data = { page, cpage, ...(creator ? { creator } : {}), ...(formato ? { formato } : {}) };
  return queryOptions({ queryKey: ["creator-dashboard", data], queryFn: () => getCreatorDashboard({ data }), staleTime: 30_000 });
}
const button = "inline-flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50";
const secondary = "inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50";
const input = "w-full rounded-xl border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring";
function date(value: string | null) { return value ? new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "Ainda não atualizado"; }
function instagramLink(value: string | null) {
  if (!value) return undefined;
  try { const u = new URL(value); return u.protocol === "https:" && ["instagram.com", "www.instagram.com"].includes(u.hostname) ? value : undefined; } catch { return undefined; }
}

export const Route = createFileRoute("/_authenticated/criadores")({
  validateSearch: (s: Record<string, unknown>): Filters => ({
    ...(typeof s["page"] === "number" && Number.isFinite(s["page"]) ? { page: Math.trunc(s["page"]) } : {}),
    ...(typeof s["cpage"] === "number" && Number.isFinite(s["cpage"]) ? { cpage: Math.trunc(s["cpage"]) } : {}),
    ...(typeof s["creator"] === "string" ? { creator: s["creator"] } : {}),
    ...(typeof s["formato"] === "string" ? { formato: s["formato"] } : {}),
  }),
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => { await Promise.all([context.queryClient.ensureQueryData(statusOptions()), context.queryClient.ensureQueryData(dashboardOptions(deps))]); },
  head: () => ({ meta: [
    { title: "Criadores — Entre o Hype e a Crítica" },
    { name: "description", content: "Conecte seu Instagram profissional pela Meta e acompanhe publicações dos criadores de referência." },
    { property: "og:title", content: "Criadores — Entre o Hype e a Crítica" },
    { property: "og:description", content: "Perfis de referência, publicações e monitoramento do Instagram." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  pendingComponent: () => <p role="status" className="p-8 text-muted-foreground">Carregando criadores…</p>,
  errorComponent: () => <CreatorError />,
  notFoundComponent: () => <p>Não encontramos esta página de criadores.</p>,
  component: Creators,
});
function CreatorError() {
  const router = useRouter();
  return <div className="rounded-3xl border p-8"><p>Não foi possível carregar Criadores.</p><button className={`${button} mt-4`} onClick={() => router.invalidate()}>Tentar novamente</button></div>;
}
function Creators() {
  const filters = Route.useSearch();
  const navigate = Route.useNavigate();
  const qc = useQueryClient();
  const { data: status } = useSuspenseQuery(statusOptions());
  const { data } = useSuspenseQuery(dashboardOptions(filters));
  const [token, setToken] = useState("");
  const [username, setUsername] = useState("");
  const [editoria, setEditoria] = useState("geral");
  const [connectionOpen, setConnectionOpen] = useState(false);
  const connectFn = useServerFn(connectInstagram);
  const disconnectFn = useServerFn(disconnectInstagram);
  const addFn = useServerFn(addCreator);
  const activeFn = useServerFn(setCreatorActive);
  const syncFn = useServerFn(syncCreatorsNow);
  const invalidate = async () => { await Promise.all([qc.invalidateQueries({ queryKey: ["instagram-status"] }), qc.invalidateQueries({ queryKey: ["creator-dashboard"] })]); };
  const onError = () => toast.error("Não foi possível concluir. Tente novamente.");
  const connect = useMutation({ mutationFn: connectFn, onError, onSuccess: async (r) => {
    setToken("");
    if (r.ok) { setConnectionOpen(false); toast.success(`Instagram conectado${r.igUsername ? `: @${r.igUsername}` : ""}!`); await invalidate(); }
    else toast.error(r.error);
  } });
  const disconnect = useMutation({ mutationFn: disconnectFn, onError, onSuccess: async () => { toast.success("Instagram desconectado. Seus criadores e posts foram mantidos."); await invalidate(); } });
  const add = useMutation({ mutationFn: addFn, onError, onSuccess: async (r) => {
    if (r.ok) { setUsername(""); toast.success(`Criador salvo: ${r.posts} publicações coletadas.`); } else toast.error(r.error);
    await invalidate();
  } });
  const active = useMutation({ mutationFn: activeFn, onError, onSuccess: invalidate });
  const sync = useMutation({ mutationFn: syncFn, onError, onSuccess: async (r) => {
    const result = r.result;
    if ("skipped" in result) toast.info(result["skipped"] === "not_connected" ? "Conecte seu Instagram primeiro." : "Uma atualização já está em andamento ou está pausada.");
    else if (Object.values(result).some((v) => typeof v === "string" && v.startsWith("erro:"))) toast.error("Alguns perfis não atualizaram. Confira os avisos abaixo.");
    else toast.success("Consulta concluída. Publicações atualizadas.");
    await invalidate();
  } });
  const busy = connect.isPending || disconnect.isPending || add.isPending || sync.isPending;
  const page = Math.max(1, filters.page ?? 1);
  const cpage = Math.max(1, filters.cpage ?? 1);
  const change = (values: Filters) => navigate({ to: ".", search: (prev) => ({ ...prev, ...values }) });
  return <div className="space-y-6">
    <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
      <div><p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Suas referências, em um só lugar</p><h1 className="mt-2 text-4xl text-primary sm:text-5xl">Criadores</h1><p className="mt-2 text-muted-foreground">Acompanhe perfis profissionais e encontre referências para seus próximos conteúdos.</p></div>
      <button className={button} disabled={!status.connected || busy} onClick={() => sync.mutate({})}><RefreshCw className={`size-4 ${sync.isPending ? "animate-spin" : ""}`} />{sync.isPending ? "Atualizando…" : "Atualizar agora"}</button>
    </div>
    <section aria-label="Conexão da Meta" className="rounded-3xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4"><div className="flex min-w-0 gap-3"><div className="rounded-2xl bg-accent p-3 text-primary"><Instagram className="size-6" /></div><div className="min-w-0"><h2 className="font-sans text-lg font-bold">Conexão da Meta</h2><p className="text-sm text-muted-foreground">{status.connected ? `@${status.igUsername ?? "Instagram profissional"} · ${status.pageName ?? "Página vinculada"}` : "Seu Instagram ainda não está conectado ao painel."}</p><span className="mt-2 inline-block rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">{status.connected ? "Conectado" : "Aguardando conexão"}</span></div></div>
      {status.connected && <div className="flex flex-wrap gap-2"><button className={secondary} disabled={busy} onClick={() => setConnectionOpen(!connectionOpen)}>Renovar acesso</button><button className={secondary} disabled={busy} onClick={() => { if (window.confirm("Desconectar o Instagram? Seus criadores e publicações serão mantidos.")) disconnect.mutate({}); }}>Desconectar</button></div>}</div>
      {status.connected && <p className="mt-4 text-xs text-muted-foreground">Última consulta: {date(status.lastRunAt)}{status.tokenExpiresAt ? ` · Acesso até ${date(status.tokenExpiresAt)}` : " · Validade não informada pela Meta"}</p>}
      {status.pausedReason && <p role="alert" className="mt-4 rounded-xl border p-3 text-sm">Atualização pausada: {status.pausedReason} Renove o acesso e clique em Atualizar agora.</p>}
      {(!status.connected || connectionOpen) && <div className="mt-5 border-t pt-5">
        <p className="text-sm">Vincular Instagram e Facebook é o primeiro passo. Para ler os perfis aqui, autorize também o acesso no seu aplicativo da Meta.</p>
        <details className="mt-3 rounded-xl bg-accent p-4 text-sm"><summary className="cursor-pointer font-bold">Como conseguir a chave de acesso</summary><ol className="mt-3 list-decimal space-y-2 pl-5"><li>No Meta for Developers, crie ou abra seu aplicativo com acesso ao Instagram pela conta do Facebook.</li><li>Abra o Explorador da API Graph, selecione seu aplicativo e gere um token de usuário do Facebook.</li><li>Autorize a Página que você vinculou ao Instagram. Permissões usadas: <span className="break-words">instagram_basic, instagram_manage_insights, pages_show_list, pages_read_engagement e business_management.</span></li><li>Cole a chave no campo abaixo. Contas fora dos papéis de teste do aplicativo podem exigir aprovação da Meta.</li></ol><a href="https://developers.facebook.com/tools/explorer/" target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 font-bold text-primary">Abrir Explorador da Meta <ExternalLink className="size-3" /></a></details>
        <form className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={(e) => { e.preventDefault(); connect.mutate({ data: { token } }); }}><label className="min-w-0 flex-1 text-sm font-medium">Chave de acesso da Meta<input type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} minLength={20} maxLength={2000} required className={`${input} mt-1`} placeholder="Cole sua chave aqui, não no chat" /></label><button className={button} disabled={busy || token.trim().length < 20}>{connect.isPending ? "Validando acesso…" : "Conectar Instagram"}</button></form>
        <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground"><ShieldCheck className="size-4 shrink-0" />A chave não é exibida novamente. Nenhuma publicação será feita na sua conta por esta tela.</p>
      </div>}
    </section>
    <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start"><LinkForm onSaved={invalidate} /><CollectorCard ready={status.ingestReady} lastAt={status.ingestLastAt} lastSaved={status.ingestLastSaved} /></div>
    <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
      <section aria-label="Perfis monitorados" className="min-w-0 space-y-4"><div className="flex items-center gap-2"><Users className="size-5 text-primary" /><h2 className="font-sans text-xl font-bold">Perfis de referência</h2><span className="text-sm text-muted-foreground">({data.creatorCount})</span></div>
        <form className="space-y-3 rounded-2xl border p-4" onSubmit={(e) => { e.preventDefault(); const value = normalizeUsername(username); if (!value) { toast.error("Informe um @usuário ou link de perfil válido, não um link de publicação."); return; } add.mutate({ data: { username: value, editoria } }); }}>
          <label className="block text-sm font-medium">Perfil do Instagram<input className={`${input} mt-1`} placeholder="@criador ou link do perfil" value={username} onChange={(e) => setUsername(e.target.value)} required disabled={!status.connected || busy} /></label>
          <label className="block text-sm font-medium">Editoria<select className={`${input} mt-1`} value={editoria} onChange={(e) => setEditoria(e.target.value)}>{EDITORIAS.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}</select></label>
          <button className={`${button} w-full`} disabled={!status.connected || busy}>{add.isPending ? "Buscando publicações…" : "Adicionar criador"}</button>
          <p className="text-xs text-muted-foreground">A Meta permite consultar contas profissionais públicas. Perfis pessoais não são compatíveis.</p>
        </form>
        {data.creators.length === 0 && <p className="rounded-2xl bg-accent p-5 text-sm text-muted-foreground">{cpage > 1 ? "Nenhum perfil nesta página." : "Adicione seu primeiro criador após conectar o Instagram."}</p>}
        {data.creators.map((c) => <article key={c.id} className="space-y-3 rounded-2xl border p-4"><div className="min-w-0"><a className="break-all font-bold text-primary" href={`https://www.instagram.com/${c.username}/`} target="_blank" rel="noreferrer">@{c.username}</a><p className="text-sm">{c.name}</p><p className="text-xs text-muted-foreground">{EDITORIAS.find((e) => e.id === c.editoria)?.label ?? c.editoria} · {compactNumber(c.followers_count)} seguidores</p></div><p className="text-xs text-muted-foreground">{date(c.last_synced_at)}</p>{c.last_error && <p role="alert" className="break-words text-xs">{c.last_error}</p>}<div className="flex flex-wrap gap-2"><button className={secondary} onClick={() => change({ creator: c.id, page: 1 })}>Ver publicações</button><button className={secondary} disabled={active.isPending || busy} onClick={() => active.mutate({ data: { id: c.id, active: !c.active } })}>{c.active ? "Pausar" : "Retomar"}</button></div><p className="text-xs text-muted-foreground">{c.active ? "Monitoramento ativo" : "Monitoramento pausado"}</p></article>)}
        {(data.creatorCount > 20 || cpage > 1) && <div className="flex items-center justify-between gap-2"><button className={secondary} disabled={cpage <= 1} onClick={() => change({ cpage: cpage - 1 })}>Perfis anteriores</button><button className={secondary} disabled={cpage * 20 >= data.creatorCount} onClick={() => change({ cpage: cpage + 1 })}>Mais perfis</button></div>}
      </section>
      <section aria-label="Publicações dos criadores" className="min-w-0 space-y-4"><div><h2 className="font-sans text-xl font-bold">Publicações <span className="text-sm font-normal text-muted-foreground">({data.postCount})</span></h2><p className="mt-1 text-sm text-muted-foreground">Mais recentes primeiro. Chegam pelo coletor externo ou pelos links que você salvar.</p></div>
        <div className="flex flex-wrap gap-2"><button className={filters.formato ? secondary : button} onClick={() => change({ formato: undefined, page: 1 })}>Todos os formatos</button>{FORMATOS.map((f) => <button key={f.id} className={filters.formato === f.id ? button : secondary} onClick={() => change({ formato: f.id, page: 1 })}>{f.label}</button>)}</div>
        {filters.creator && <button className={secondary} onClick={() => change({ creator: undefined, page: 1 })}>Limpar filtro de criador</button>}
        {data.posts.length === 0 && <div className="rounded-3xl border-2 border-dashed bg-accent/40 px-5 py-14 text-center"><ImageIcon className="mx-auto size-8 text-primary" /><h3 className="mt-3 font-sans text-lg font-bold">Nenhuma publicação por aqui ainda</h3><p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">{filters.creator || filters.formato ? "Experimente limpar os filtros ou atualizar os perfis." : "Salve o link de uma publicação ou ligue o coletor externo para começar a reunir suas referências."}</p></div>}
        <div className="grid gap-4 sm:grid-cols-2">{data.posts.map((p) => <article key={p.id} className="overflow-hidden rounded-2xl border bg-card">{p.preview_url ? <img src={p.preview_url} alt={`Publicação de @${p.creators?.username ?? "criador"}`} width={600} height={450} loading="lazy" className="aspect-[4/3] w-full object-cover" /> : <div className="flex aspect-[4/3] items-center justify-center bg-accent text-muted-foreground">{p.media_type === "VIDEO" ? "Vídeo · abra no Instagram" : "Prévia indisponível"}</div>}<div className="space-y-3 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><span className="break-all text-sm font-bold">@{p.creators?.username ?? "criador"}</span><span className="rounded-full bg-accent px-2 py-1 text-xs font-bold">{FORMATOS.find((f) => f.id === p.formato)?.label ?? p.formato}</span></div><p className="text-xs text-muted-foreground">{date(p.posted_at)}</p><p className="line-clamp-4 whitespace-pre-wrap break-words text-sm">{p.caption || "Sem legenda"}</p><p className="text-xs text-muted-foreground">{compactNumber(p.like_count)} curtidas · {compactNumber(p.comments_count)} comentários</p>{instagramLink(p.permalink) && <a href={instagramLink(p.permalink)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-bold text-primary">Abrir no Instagram <ExternalLink className="size-3" /></a>}<LoveReadingBlock postId={p.id} analysis={p.analysis} hasText={!!p.caption || !!p.analysis?.observacoes} onDone={invalidate} /></div></article>)}</div>
        {(data.postCount > 24 || page > 1) && <div className="flex items-center justify-between gap-2"><button className={secondary} disabled={page <= 1} onClick={() => change({ page: page - 1 })}>Anterior</button><span className="text-sm">Página {page}</span><button className={secondary} disabled={page * 24 >= data.postCount} onClick={() => change({ page: page + 1 })}>Próxima</button></div>}
      </section>
    </div>
  </div>;
}
