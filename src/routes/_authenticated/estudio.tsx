import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import { toast } from "sonner";
import { Download, ImageIcon, Loader2, Plus, Search, Trash2, User, Film, Tv, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { getPhotos, searchPhotos } from "@/lib/tmdb.functions";
import { searchWebPhotos, type WebPhoto } from "@/lib/web-photos.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/estudio")({
  head: () => ({
    meta: [
      { title: "Estúdio de posts — Entre o Hype e a Crítica" },
      { name: "description", content: "Posts estáticos e carrosséis com fotos dos filmes, séries e pessoas citados." },
      { property: "og:title", content: "Estúdio de posts — Entre o Hype e a Crítica" },
      { property: "og:description", content: "Posts estáticos e carrosséis com fotos dos filmes, séries e pessoas citados." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Estudio,
});

type Kind = "movie" | "tv" | "person";
type Result = { id: number; kind: Kind; name: string; detail: string | null; image: string | null };
type Photo = { path: string; kind: string; width: number; height: number };
type Slide = { image: string | null; title: string; text: string };
type Modelo = "manchete" | "faixa" | "moldura" | "revista" | "polaroid" | "dividido" | "letreiro" | "minimal";
type Formato = "retrato" | "quadrado" | "stories" | "paisagem";
const FORMATOS: Record<Formato, { label: string; h: number }> = {
  retrato: { label: "Feed 4:5", h: 1350 }, quadrado: { label: "Quadrado 1:1", h: 1080 }, stories: { label: "Stories/Reels 9:16", h: 1920 }, paisagem: { label: "Capa/X 16:9", h: 608 },
};
type Paleta = "oficial" | "musica";

const IMG = (path: string, size = "w342") => (path.startsWith("http") ? path : `https://image.tmdb.org/t/p/${size}${path}`);
const PALETAS: Record<Paleta, { label: string; main: string; accent: string; mainText: string; accentText: string; tag: string }> = {
  oficial: { label: "Laranja + amarelo", main: "bg-primary", accent: "bg-amarelo", mainText: "text-primary", accentText: "text-amarelo", tag: "Cinema & Séries" },
  musica: { label: "Magenta + turquesa", main: "bg-magenta", accent: "bg-turquesa", mainText: "text-magenta", accentText: "text-turquesa", tag: "Música" },
};
const MODELOS: { id: Modelo; label: string; hint: string }[] = [
  { id: "manchete", label: "Manchete", hint: "Foto inteira, título por cima" },
  { id: "faixa", label: "Faixa", hint: "Foto em cima, bloco de cor embaixo" },
  { id: "moldura", label: "Moldura", hint: "Fundo colorido, foto emoldurada" },
  { id: "revista", label: "Capa de revista", hint: "Logo grande no topo, chamadas laterais" },
  { id: "polaroid", label: "Polaroid", hint: "Foto inclinada com fita, legenda manuscrita" },
  { id: "dividido", label: "Dividido", hint: "Metade foto, metade texto lado a lado" },
  { id: "letreiro", label: "Letreiro", hint: "Título gigante atrás, foto em recorte" },
  { id: "minimal", label: "Crítica", hint: "Fundo branco, citação e nota em destaque" },
];
const KIND_ICON = { movie: Film, tv: Tv, person: User };

function Estudio() {
  const search = useServerFn(searchPhotos);
  const photos = useServerFn(getPhotos);

  const [citados, setCitados] = useState("");
  const [busy, setBusy] = useState(false);
  const [groups, setGroups] = useState<{ query: string; results: Result[] }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Result | null>(null);
  const [gallery, setGallery] = useState<Photo[]>([]);
  const [galleryBusy, setGalleryBusy] = useState(false);

  const [slides, setSlides] = useState<Slide[]>([{ image: null, title: "", text: "" }]);
  const [current, setCurrent] = useState(0);
  const [modelo, setModelo] = useState<Modelo>("manchete");
  const [paleta, setPaleta] = useState<Paleta>("oficial");
  const [tag, setTag] = useState(PALETAS.oficial.tag);
  const [formato, setFormato] = useState<Formato>("retrato");
  const webSearch = useServerFn(searchWebPhotos);
  const [webGroups, setWebGroups] = useState<{ query: string; photos: WebPhoto[] }[]>([]);
  const [marca, setMarca] = useState(false);
  const [exporting, setExporting] = useState(false);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  const slide = slides[current] ?? slides[0]!;
  const update = (patch: Partial<Slide>) => setSlides((s) => s.map((x, i) => (i === current ? { ...x, ...patch } : x)));

  async function runSearch() {
    const queries = citados.split(/[,;\n]/).map((q) => q.trim()).filter(Boolean).slice(0, 6);
    if (!queries.length) return;
    setBusy(true);
    setOpen(null);
    try {
      const [r, w] = await Promise.all([search({ data: { queries } }), webSearch({ data: { queries } }).catch(() => null)]);
      setGroups(r.groups);
      setWebGroups(w?.groups ?? []);
      setError(r.error ?? w?.error ?? null);
    } catch {
      setError("Não foi possível buscar fotos agora.");
    } finally {
      setBusy(false);
    }
  }

  async function openResult(r: Result) {
    setOpen(r);
    setGallery([]);
    setGalleryBusy(true);
    try {
      const res = await photos({ data: { kind: r.kind, id: r.id } });
      setGallery(res.images);
      if (res.error) toast.error(res.error);
    } finally {
      setGalleryBusy(false);
    }
  }

  function addSlide() {
    if (slides.length >= 10) { toast.message("O carrossel vai até 10 slides."); return; }
    setSlides((s) => [...s, { image: null, title: "", text: "" }]);
    setCurrent(slides.length);
  }
  function removeSlide(i: number) {
    if (slides.length === 1) return;
    setSlides((s) => s.filter((_, j) => j !== i));
    setCurrent((c) => Math.max(0, c >= i ? c - 1 : c));
  }

  async function download() {
    setExporting(true);
    try {
      for (let i = 0; i < slides.length; i++) {
        const node = refs.current[i];
        if (!node) continue;
        const url = await toPng(node, { pixelRatio: 1, cacheBust: true });
        const a = document.createElement("a");
        a.href = url;
        a.download = `entre-o-hype-${slides.length > 1 ? `slide-${i + 1}` : "post"}.png`;
        a.click();
      }
      toast.success(slides.length > 1 ? `${slides.length} slides baixados!` : "Post baixado!");
    } catch (e) {
      console.error(e);
      toast.error("Não consegui gerar a imagem. Tente de novo.");
    } finally {
      setExporting(false);
    }
  }

  const H = FORMATOS[formato].h;
  const scale = formato === "stories" ? 0.3 : 0.4;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl text-primary">Estúdio de posts</h1>
        <p className="mt-1 text-muted-foreground">Busque fotos oficiais de quem e do que é citado, escolha um modelo e baixe o post ou carrossel.</p>
      </div>

      <section className="rounded-3xl border bg-card p-5">
        <Label htmlFor="citados" className="text-base font-semibold">Quem ou o que é citado no post?</Label>
        <p className="mb-3 text-sm text-muted-foreground">Separe por vírgula. Ex.: Pedro Pascal, The Last of Us, Bella Ramsey</p>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void runSearch(); }}>
          <Input id="citados" value={citados} onChange={(e) => setCitados(e.target.value)} placeholder="Filmes, séries ou pessoas" />
          <Button type="submit" disabled={busy || !citados.trim()}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Buscar fotos
          </Button>
        </form>
        {error && <p className="mt-3 rounded-xl bg-accent px-3 py-2 text-sm text-accent-foreground">{error}</p>}

        {open ? (
          <div className="mt-5">
            <button onClick={() => setOpen(null)} className="mb-3 flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              <ArrowLeft className="h-4 w-4" /> Voltar aos resultados
            </button>
            <p className="mb-2 font-semibold">Fotos de {open.name} — clique para usar no slide {current + 1}</p>
            {galleryBusy ? (
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            ) : gallery.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma foto encontrada.</p>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6">
                {gallery.map((p) => (
                  <button
                    key={p.path}
                    onClick={() => { update({ image: p.path }); toast.success(`Foto aplicada no slide ${current + 1}`); }}
                    className={cn("overflow-hidden rounded-xl border-2 transition hover:border-primary", slide.image === p.path ? "border-primary" : "border-transparent")}
                  >
                    <img src={IMG(p.path, "w300")} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          groups.map((g) => (
            <div key={g.query} className="mt-5">
              <p className="mb-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">{g.query}</p>
              {g.results.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nada encontrado no TMDB.</p>
              ) : (
                <div className="flex gap-3 overflow-x-auto pb-2">
                  {g.results.map((r) => {
                    const Icon = KIND_ICON[r.kind];
                    return (
                      <button key={`${r.kind}-${r.id}`} onClick={() => void openResult(r)} className="w-28 shrink-0 text-left">
                        <div className="flex aspect-[2/3] items-center justify-center overflow-hidden rounded-xl bg-muted">
                          {r.image ? <img src={IMG(r.image, "w185")} alt={r.name} loading="lazy" className="h-full w-full object-cover" /> : <Icon className="h-8 w-8 text-muted-foreground" />}
                        </div>
                        <p className="mt-1 line-clamp-2 text-sm font-medium">{r.name}</p>
                        <p className="flex items-center gap-1 text-xs text-muted-foreground"><Icon className="h-3 w-3" /> {r.detail}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))
        )}
        {!open && webGroups.some((g) => g.photos.length) && (
          <div className="mt-6 border-t pt-4">
            <p className="font-semibold">Fotos da web (música, eventos, shows)</p>
            <p className="mb-3 text-xs text-muted-foreground">Imagens livres do Wikimedia Commons — confira o crédito do autor antes de publicar.</p>
            {webGroups.filter((g) => g.photos.length).map((g) => (
              <div key={g.query} className="mb-4">
                <p className="mb-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">{g.query}</p>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {g.photos.map((ph) => (
                    <button key={ph.url} title={ph.credit ? `${ph.title} — ${ph.credit}` : ph.title}
                      onClick={() => { update({ image: ph.url }); toast.success(`Foto aplicada no slide ${current + 1}`); }}
                      className={cn("w-28 shrink-0 overflow-hidden rounded-xl border-2 hover:border-primary", slide.image === ph.url ? "border-primary" : "border-transparent")}>
                      <img src={ph.thumb} alt={ph.title} loading="lazy" className="aspect-square w-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_auto]">
        <section className="space-y-5 rounded-3xl border bg-card p-5">
          <div>
            <p className="mb-2 font-semibold">Direção de arte (sugestões para testar)</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {MODELOS.map((m) => (
                <button key={m.id} onClick={() => setModelo(m.id)} className={cn("rounded-2xl border-2 p-3 text-left", modelo === m.id ? "border-primary bg-accent" : "border-border")}>
                  <p className="font-semibold">{m.label}</p>
                  <p className="text-xs text-muted-foreground">{m.hint}</p>
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-4">
            <div>
              <p className="mb-2 text-sm font-semibold">Cores</p>
              <div className="flex gap-2">
                {(Object.keys(PALETAS) as Paleta[]).map((p) => (
                  <button key={p} onClick={() => { setPaleta(p); setTag(PALETAS[p].tag); }} className={cn("flex items-center gap-2 rounded-full border-2 px-3 py-1.5 text-sm", paleta === p ? "border-foreground" : "border-border")}>
                    <span className={cn("h-4 w-4 rounded-full", PALETAS[p].main)} />
                    <span className={cn("-ml-3 h-4 w-4 rounded-full", PALETAS[p].accent)} />
                    {PALETAS[p].label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold">Formato</p>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(FORMATOS) as Formato[]).map((f) => (
                  <button key={f} onClick={() => setFormato(f)} className={cn("rounded-full border-2 px-3 py-1.5 text-sm", formato === f ? "border-foreground" : "border-border")}>
                    {FORMATOS[f].label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-end gap-2 pb-1.5">
              <Switch id="marca" checked={marca} onCheckedChange={setMarca} />
              <Label htmlFor="marca">Marca d'água</Label>
            </div>
          </div>

          <div>
            <Label htmlFor="tag">Selo</Label>
            <Input id="tag" value={tag} onChange={(e) => setTag(e.target.value)} maxLength={30} className="mt-1" />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="font-semibold">Slides ({slides.length}/10)</p>
              <Button size="sm" variant="outline" onClick={addSlide}><Plus className="h-4 w-4" /> Slide</Button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {slides.map((s, i) => (
                <div key={i} className="relative shrink-0">
                  <button onClick={() => setCurrent(i)} className={cn("flex h-16 w-14 items-center justify-center overflow-hidden rounded-lg border-2 bg-muted text-sm font-bold", i === current ? "border-primary" : "border-transparent")}>
                    {s.image ? <img src={IMG(s.image, "w185")} alt="" className="h-full w-full object-cover" /> : i + 1}
                  </button>
                  {slides.length > 1 && (
                    <button onClick={() => removeSlide(i)} aria-label={`Remover slide ${i + 1}`} className="absolute -right-1 -top-1 rounded-full bg-background p-0.5 shadow">
                      <Trash2 className="h-3 w-3 text-destructive" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <Label htmlFor="titulo">{current === 0 ? "Manchete" : `Título do slide ${current + 1}`}</Label>
              <Input id="titulo" value={slide.title} onChange={(e) => update({ title: e.target.value })} maxLength={90} className="mt-1" placeholder="Ex.: The Last of Us volta em abril" />
            </div>
            <div>
              <Label htmlFor="texto">Texto de apoio</Label>
              <Textarea id="texto" value={slide.text} onChange={(e) => update({ text: e.target.value })} maxLength={280} className="mt-1" rows={3} />
            </div>
            {!slide.image && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><ImageIcon className="h-4 w-4" /> Busque acima e clique numa foto para colocá-la neste slide.</p>
            )}
          </div>

          <Button onClick={() => void download()} disabled={exporting} className="w-full">
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {slides.length > 1 ? `Baixar carrossel (${slides.length} imagens)` : "Baixar post"}
          </Button>
        </section>

        <section className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-2 text-sm font-semibold text-muted-foreground">Prévia do slide {current + 1}</p>
          <div className="overflow-hidden rounded-2xl shadow-lg" style={{ width: 1080 * scale, height: H * scale }}>
            <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
              <SlideArt slide={slide} index={current} total={slides.length} modelo={modelo} paleta={paleta} tag={tag} marca={marca} height={H} />
            </div>
          </div>
        </section>
      </div>

      {/* Full-size copies used only for exporting the PNGs. */}
      <div aria-hidden className="pointer-events-none fixed -left-[10000px] top-0">
        {slides.map((s, i) => (
          <div key={i} ref={(el) => { refs.current[i] = el; }}>
            <SlideArt slide={s} index={i} total={slides.length} modelo={modelo} paleta={paleta} tag={tag} marca={marca} height={H} />
          </div>
        ))}
      </div>
    </div>
  );
}

function SlideArt({ slide, index, total, modelo, paleta, tag, marca, height }: { slide: Slide; index: number; total: number; modelo: Modelo; paleta: Paleta; tag: string; marca: boolean; height: number }) {
  const p = PALETAS[paleta];
  const cover = index === 0;
  const photo = slide.image ? (
    <img src={IMG(slide.image, "original")} crossOrigin="anonymous" alt="" className="h-full w-full object-cover" />
  ) : (
    <div className="flex h-full w-full items-center justify-center bg-muted text-5xl text-muted-foreground">sem foto</div>
  );
  const title = <h2 className={cn("font-display leading-[1.05]", cover ? "text-[92px]" : "text-[68px]")}>{slide.title || (cover ? "Sua manchete aqui" : "")}</h2>;
  const text = slide.text ? <p className="mt-6 text-[36px] font-medium leading-snug">{slide.text}</p> : null;
  const selo = tag ? <span className={cn("inline-block rounded-full px-7 py-3 text-[30px] font-bold uppercase tracking-wider text-tinta", p.accent)}>{tag}</span> : null;
  const footer = (
    <div className="absolute bottom-10 right-12 flex items-center gap-6 text-[28px] font-semibold">
      {total > 1 && <span>{index + 1}/{total}</span>}
      {marca && <span className="font-display text-[34px]">Entre o Hype e a Crítica</span>}
    </div>
  );

  return (
    <div className="relative overflow-hidden bg-background font-sans" style={{ width: 1080, height }}>
      {modelo === "manchete" && (
        <>
          <div className="absolute inset-0">{photo}</div>
          <div className="absolute inset-0 bg-gradient-to-t from-tinta via-tinta/40 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-16 pb-28 text-primary-foreground">
            {selo}
            <div className={cn("mt-6 h-2 w-40", p.main)} />
            <div className="mt-6">{title}{text}</div>
          </div>
          <div className="text-primary-foreground">{footer}</div>
        </>
      )}
      {modelo === "faixa" && (
        <>
          <div className="absolute inset-x-0 top-0" style={{ height: height * 0.6 }}>{photo}</div>
          <div className={cn("absolute inset-x-0 bottom-0 p-16 pb-24 text-primary-foreground", p.main)} style={{ top: height * 0.6 }}>
            <div className="-mt-[100px] mb-8">{selo}</div>
            {title}
            {text}
          </div>
          <div className="text-primary-foreground">{footer}</div>
        </>
      )}
      {modelo === "moldura" && (
        <>
          <div className={cn("absolute inset-0", p.main)} />
          <div className="absolute inset-0 flex flex-col p-14 pb-24 text-primary-foreground">
            <div className="flex items-start justify-between gap-6">{selo}</div>
            <div className="mt-8 min-h-0 flex-1 overflow-hidden rounded-[48px] border-[14px] border-background shadow-2xl">{photo}</div>
            <div className="mt-10">{title}{text}</div>
          </div>
          <div className="text-primary-foreground">{footer}</div>
        </>
      )}
      {modelo === "revista" && (
        <>
          <div className="absolute inset-0">{photo}</div>
          <div className="absolute inset-x-0 top-0 h-[40%] bg-gradient-to-b from-tinta/70 to-transparent" />
          <div className="absolute inset-0 flex flex-col p-14 pb-24 text-primary-foreground">
            <p className={cn("font-display text-[120px] leading-none", p.accentText)}>Entre o Hype</p>
            <div className="mt-4 flex items-center gap-4">{selo}<span className="text-[26px] font-bold uppercase tracking-[0.3em]">edição {String(index + 1).padStart(2, "0")}</span></div>
            <div className="mt-auto max-w-[80%]">
              <div className={cn("mb-4 inline-block px-4 py-1 text-[26px] font-black uppercase text-tinta", p.accent)}>exclusivo</div>
              <div className="[text-shadow:0_4px_24px_rgb(0_0_0/0.5)]">{title}{text}</div>
            </div>
          </div>
          <div className="text-primary-foreground">{footer}</div>
        </>
      )}
      {modelo === "polaroid" && (
        <>
          <div className={cn("absolute inset-0", p.accent)} />
          <div className="absolute inset-0 flex flex-col items-center p-16 pb-24 text-tinta">
            <div className="relative mt-6 w-[78%] -rotate-3 bg-background p-6 pb-24 shadow-2xl" style={{ height: height * 0.58 }}>
              <div className={cn("absolute -top-6 left-1/2 h-12 w-48 -translate-x-1/2 rotate-2 opacity-80", p.main)} />
              <div className="h-full w-full overflow-hidden">{photo}</div>
              <p className="absolute bottom-6 left-8 font-display text-[44px]">{tag}</p>
            </div>
            <div className="mt-12 w-full">{title}{text}</div>
          </div>
          <div className="text-tinta">{footer}</div>
        </>
      )}
      {modelo === "dividido" && (
        <>
          <div className="absolute inset-y-0 left-0 w-1/2">{photo}</div>
          <div className={cn("absolute inset-y-0 right-0 flex w-1/2 flex-col justify-center p-12 pb-24 text-primary-foreground", p.main)}>
            <div className="mb-8">{selo}</div>
            <div className="[&_h2]:text-[64px] [&_p]:text-[30px]">{title}{text}</div>
          </div>
          <div className="text-primary-foreground">{footer}</div>
        </>
      )}
      {modelo === "letreiro" && (
        <>
          <div className={cn("absolute inset-0", p.main)} />
          <p className={cn("absolute inset-x-0 top-10 break-words px-8 text-center font-display text-[190px] uppercase leading-[0.85] opacity-90", p.accentText)}>{slide.title.split(" ").slice(0, 3).join(" ") || "Hype"}</p>
          <div className="absolute inset-x-24 bottom-[30%] top-[30%] overflow-hidden rounded-t-full border-[10px] border-background shadow-2xl">{photo}</div>
          <div className="absolute inset-x-0 bottom-0 p-14 pb-24 text-center text-primary-foreground">
            <div className="mb-4">{selo}</div>
            {text ?? <p className="text-[40px] font-semibold">{slide.title}</p>}
          </div>
          <div className="text-primary-foreground">{footer}</div>
        </>
      )}
      {modelo === "minimal" && (
        <>
          <div className="absolute inset-0 flex flex-col p-16 pb-24 text-tinta">
            <div className="flex items-center justify-between">{selo}<span className={cn("font-display text-[60px]", p.mainText)}>“</span></div>
            <div className="mt-8">{title}{text}</div>
            <div className="mt-10 min-h-0 flex-1 overflow-hidden rounded-[32px] grayscale-[20%]">{photo}</div>
          </div>
          <div className={cn("absolute inset-x-0 bottom-0 h-4", p.main)} />
          <div className="text-tinta">{footer}</div>
        </>
      )}
    </div>
  );
}
