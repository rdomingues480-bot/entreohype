import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link2, Radio, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { analyzeCreatorPost, saveCreatorLink } from "@/lib/instagram.functions";
import { FORMATOS, parsePostLink, type PostAnalysis } from "@/lib/instagram";

const button = "inline-flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50";
const secondary = "inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50";
const input = "mt-1 w-full rounded-xl border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

export function LinkForm({ onSaved }: { onSaved: () => Promise<void> }) {
  const [link, setLink] = useState("");
  const [username, setUsername] = useState("");
  const [formato, setFormato] = useState("");
  const [caption, setCaption] = useState("");
  const [notes, setNotes] = useState("");
  const [analisar, setAnalisar] = useState(true);
  const saveFn = useServerFn(saveCreatorLink);
  const parsed = parsePostLink(link);
  const save = useMutation({
    mutationFn: saveFn,
    onError: () => toast.error("Não foi possível salvar. Tente novamente."),
    onSuccess: async (r) => {
      if (!r.ok) { toast.error(r.error); return; }
      setLink(""); setUsername(""); setFormato(""); setCaption(""); setNotes("");
      if (r.analysisError) toast.warning(`Referência salva. ${r.analysisError}`);
      else toast.success(r.analyzed ? "Referência salva com a leitura da Love." : "Referência salva.");
      await onSaved();
    },
  });
  const hasText = caption.trim().length > 0 || notes.trim().length > 0;
  return (
    <section aria-label="Salvar referência por link" className="rounded-3xl border bg-card p-5 sm:p-6">
      <div className="flex items-center gap-2"><Link2 className="size-5 text-primary" /><h2 className="font-sans text-lg font-bold">Salvar referência por link</h2></div>
      <p className="mt-1 text-sm text-muted-foreground">Cole o link de um post ou Reels que chamou sua atenção. A Love lê a legenda e o que você contar sobre ele; ela não assiste ao vídeo.</p>
      <form className="mt-4 space-y-3" onSubmit={(e) => {
        e.preventDefault();
        if (!parsed) { toast.error("Cole o link de uma publicação ou Reels do Instagram."); return; }
        save.mutate({ data: { link, analisar: analisar && hasText, ...(username.trim() ? { username } : {}), ...(formato ? { formato } : {}), ...(caption.trim() ? { caption } : {}), ...(notes.trim() ? { observacoes: notes } : {}) } });
      }}>
        <label className="block text-sm font-medium">Link da publicação<input className={input} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://www.instagram.com/reel/…" maxLength={300} required /></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium">@ do criador<input className={input} value={username} onChange={(e) => setUsername(e.target.value)} placeholder={parsed?.username ? `@${parsed.username} (do link)` : "@criador"} maxLength={60} /></label>
          <label className="block text-sm font-medium">Formato<select className={input} value={formato} onChange={(e) => setFormato(e.target.value)}><option value="">Pelo link</option>{FORMATOS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select></label>
        </div>
        <label className="block text-sm font-medium">Legenda da publicação <span className="font-normal text-muted-foreground">(copie do Instagram)</span><textarea className={input} rows={3} value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={5000} /></label>
        <label className="block text-sm font-medium">O que acontece nele <span className="font-normal text-muted-foreground">(opcional)</span><textarea className={input} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} placeholder="Ex.: abre com uma pergunta, mostra 3 cenas com texto na tela, fecha pedindo comentário" /></label>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={analisar} onChange={(e) => setAnalisar(e.target.checked)} /><span>Pedir a leitura da Love ao salvar <span className="text-muted-foreground">(usa créditos de IA; precisa da legenda ou da descrição)</span></span></label>
        <button className={button} disabled={save.isPending}>{save.isPending ? "Salvando…" : "Salvar referência"}</button>
      </form>
    </section>
  );
}

export function CollectorCard({ ready, lastAt, lastSaved }: { ready: boolean; lastAt: string | null; lastSaved: number | null }) {
  return (
    <section aria-label="Coletor externo" className="rounded-3xl border bg-card p-5 sm:p-6">
      <div className="flex items-center gap-2"><Radio className="size-5 text-primary" /><h2 className="font-sans text-lg font-bold">Coletor externo</h2></div>
      <p className="mt-1 text-sm text-muted-foreground">Um programa gratuito, rodando fora do site, lê os perfis com monitoramento ativo e entrega as publicações aqui. O Instagram não permite essa leitura de dentro do site.</p>
      <span className="mt-3 inline-block rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">{ready ? "Entrada pronta para receber" : "Aguardando a senha da coleta"}</span>
      <p className="mt-3 text-sm">{lastAt ? `Última entrega: ${new Date(lastAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}${lastSaved != null ? ` · ${lastSaved} publicações` : ""}` : "Nenhuma entrega recebida ainda."}</p>
      <p className="mt-3 text-xs text-muted-foreground">Só entram publicações de perfis cadastrados em Perfis de referência. Perfis pausados não são lidos.</p>
    </section>
  );
}

export function LoveReadingBlock({ postId, analysis, hasText, onDone }: { postId: string; analysis: PostAnalysis | null; hasText: boolean; onDone: () => Promise<void> }) {
  const analyzeFn = useServerFn(analyzeCreatorPost);
  const analyze = useMutation({
    mutationFn: analyzeFn,
    onError: () => toast.error("A Love não conseguiu concluir a leitura. Tente de novo."),
    onSuccess: async (r) => { if (r.ok) { toast.success("Leitura da Love pronta."); await onDone(); } else toast.error(r.error); },
  });
  const love = analysis?.love;
  return (
    <div className="space-y-2 border-t pt-3">
      {analysis?.observacoes && <p className="text-xs text-muted-foreground"><span className="font-bold">Sua observação:</span> {analysis.observacoes}</p>}
      {love ? (
        <details className="rounded-xl bg-accent p-3 text-sm">
          <summary className="cursor-pointer font-bold"><Sparkles className="mr-1 inline size-4 text-primary" />Leitura da Love · {love.formato}</summary>
          <div className="mt-3 space-y-3">
            <div><p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Gancho</p><p className="break-words">{love.gancho}</p></div>
            <div><p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Estrutura</p><ol className="list-decimal space-y-1 pl-5">{love.estrutura.map((s, i) => <li key={i} className="break-words">{s}</li>)}</ol></div>
            <div><p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Por que funciona</p><p className="break-words">{love.porQueFunciona}</p></div>
            <div><p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Como usar a estrutura em outras pautas</p><ul className="list-disc space-y-1 pl-5">{love.comoAdaptar.map((s, i) => <li key={i} className="break-words">{s}</li>)}</ul></div>
          </div>
        </details>
      ) : (
        <button className={secondary} disabled={analyze.isPending || !hasText} title={hasText ? undefined : "Sem legenda nem observação para a Love ler"} onClick={() => analyze.mutate({ data: { id: postId } })}><Sparkles className="size-4" />{analyze.isPending ? "A Love está lendo…" : "Pedir leitura da Love"}</button>
      )}
    </div>
  );
}
