import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, Loader2, Sparkles, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { reviewCaption, writeCaption } from "@/lib/love-seo.functions";
import { cn } from "@/lib/utils";

type Formato = "carrossel" | "reels";
type SlideText = { title: string; text: string; nota?: string };

function copy(t: string) {
  void navigator.clipboard.writeText(t).then(() => toast.success("Copiado!"));
}

function Pills<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="inline-flex rounded-full bg-muted p-1">
      {options.map(([v, l]) => (
        <button key={v} type="button" onClick={() => onChange(v)}
          className={cn("rounded-full px-4 py-1.5 text-sm font-semibold", value === v ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>{l}</button>
      ))}
    </div>
  );
}

export function SeoPanel({ slides, citados }: { slides: SlideText[]; citados: string }) {
  const [aba, setAba] = useState<"gerar" | "avaliar">("gerar");
  const [formato, setFormato] = useState<Formato>("carrossel");
  const [conteudo, setConteudo] = useState("");
  const [minha, setMinha] = useState("");
  const write = useServerFn(writeCaption);
  const review = useServerFn(reviewCaption);
  const gen = useMutation({ mutationFn: write, onError: (e) => toast.error(e.message) });
  const aud = useMutation({ mutationFn: review, onError: (e) => toast.error(e.message) });

  const fromSlides = () => slides
    .map((s, i) => [`Slide ${i + 1}: ${s.title}`, s.text, s.nota ? `Nota/lado: ${s.nota}` : ""].filter((x) => x.trim()).join("\n"))
    .filter((x) => x.replace(/Slide \d+: /, "").trim()).join("\n\n");

  function puxar() {
    const t = fromSlides();
    if (!t) { toast.error("Os slides ainda estão sem texto."); return; }
    setConteudo(t);
  }

  const g = gen.data;
  const a = aud.data;
  const notaCor = a ? (a.nota >= 75 ? "text-green-600" : a.nota >= 50 ? "text-primary" : "text-destructive") : "";

  return (
    <section className="rounded-3xl border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-2xl text-primary"><Sparkles className="h-5 w-5" /> Legenda &amp; SEO com a Love</h2>
          <p className="text-sm text-muted-foreground">Legendas que aparecem na busca do Instagram e do TikTok.</p>
        </div>
        <Pills value={aba} onChange={setAba} options={[["gerar", "Gerar legenda"], ["avaliar", "Avaliar minha legenda"]]} />
      </div>

      <div className="mt-4 flex items-center gap-3">
        <span className="text-sm font-semibold">Formato:</span>
        <Pills value={formato} onChange={setFormato} options={[["carrossel", "Carrossel / post"], ["reels", "Reels"]]} />
      </div>

      {aba === "gerar" ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="seo-conteudo">Do que fala o {formato === "reels" ? "vídeo" : "post"}?</Label>
              <Button type="button" size="sm" variant="outline" onClick={puxar}>Puxar textos dos slides</Button>
            </div>
            <Textarea id="seo-conteudo" rows={9} value={conteudo} onChange={(e) => setConteudo(e.target.value)}
              placeholder={formato === "reels" ? "Roteiro ou resumo do Reels, com o gancho dos primeiros segundos" : "Textos dos slides ou resumo do post"} />
            <Button className="w-full" disabled={gen.isPending || conteudo.trim().length < 3}
              onClick={() => gen.mutate({ data: { formato, conteudo, citados } })}>
              {gen.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />} Escrever legenda
            </Button>
          </div>
          <div className="rounded-2xl bg-muted/50 p-4">
            {g ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between"><span className="font-semibold">Legenda sugerida</span>
                  <Button size="sm" variant="ghost" onClick={() => copy(`${g.legenda}\n\n${g.hashtags.join(" ")}`)}><Copy className="h-4 w-4" /> Copiar</Button></div>
                <p className="whitespace-pre-wrap text-sm">{g.legenda}</p>
                <p className="text-sm font-semibold text-primary">{g.hashtags.join(" ")}</p>
                <div><p className="text-xs font-bold uppercase text-muted-foreground">Palavras-chave de busca</p>
                  <div className="mt-1 flex flex-wrap gap-1">{g.palavrasChave.map((k) => <span key={k} className="rounded-full bg-secondary px-2 py-0.5 text-xs">{k}</span>)}</div></div>
                {g.dicas.length > 0 && <ul className="list-disc pl-5 text-sm text-muted-foreground">{g.dicas.map((d) => <li key={d}>{d}</li>)}</ul>}
              </div>
            ) : <p className="text-sm text-muted-foreground">A legenda aparece aqui.</p>}
          </div>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="seo-minha">Cole sua legenda</Label>
            <Textarea id="seo-minha" rows={9} value={minha} onChange={(e) => setMinha(e.target.value)} placeholder="Sua legenda do jeito que você escreveu" />
            <Button className="w-full" disabled={aud.isPending || minha.trim().length < 3}
              onClick={() => aud.mutate({ data: { formato, legenda: minha, contexto: fromSlides() } })}>
              {aud.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Avaliar e refazer
            </Button>
          </div>
          <div className="rounded-2xl bg-muted/50 p-4">
            {a ? (
              <div className="space-y-3">
                <div className="flex items-baseline gap-3"><span className={cn("text-5xl font-black", notaCor)}>{Math.round(a.nota)}</span><span className="text-sm text-muted-foreground">/100 · {a.resumo}</span></div>
                <div className="space-y-2">{a.mudancas.map((m, i) => (
                  <div key={i} className="rounded-xl bg-background p-3 text-sm"><p className="font-semibold">{m.oQue}</p><p className="text-muted-foreground">Por quê: {m.porque}</p></div>
                ))}</div>
                <div className="flex items-center justify-between"><span className="font-semibold">Legenda refeita</span>
                  <Button size="sm" variant="ghost" onClick={() => copy(a.legendaRefeita)}><Copy className="h-4 w-4" /> Copiar</Button></div>
                <p className="whitespace-pre-wrap rounded-xl bg-background p-3 text-sm">{a.legendaRefeita}</p>
              </div>
            ) : <p className="text-sm text-muted-foreground">A nota, o que mudar e a versão refeita aparecem aqui.</p>}
          </div>
        </div>
      )}
    </section>
  );
}
