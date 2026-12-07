import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { toast } from "sonner";
import { Download, ImageIcon, Loader2, Plus, Search, Trash2, User, Film, Tv, ArrowLeft, RotateCcw, AlignLeft, AlignCenter, AlignRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { getPhotos, searchPhotos } from "@/lib/tmdb.functions";
import { searchWebPhotos, type WebPhoto } from "@/lib/web-photos.functions";
import { cn } from "@/lib/utils";
import { SeoPanel } from "@/components/SeoPanel";
import { PhotoCarouselArt, type PhotoTextSettings } from "@/components/PhotoCarouselArt";
import { CapCutKit } from "@/components/CapCutKit";
import { SubtitleStudio } from "@/components/SubtitleStudio";
import { PHOTO_MODELS, isPhotoModel, type PhotoModel } from "@/lib/studio-layout";

export const Route = createFileRoute("/_authenticated/estudio")({
  head: () => ({
    meta: [
      { title: "Estúdio — Posts, vídeo e legendas | Entre o Hype e a Crítica" },
      { name: "description", content: "Posts, kit CapCut e legendas dinâmicas com revisão da Love e destaques aprovados por você." },
      { property: "og:title", content: "Estúdio — Posts, vídeo e legendas | Entre o Hype e a Crítica" },
      { property: "og:description", content: "Posts, kit CapCut e legendas dinâmicas com revisão da Love e destaques aprovados por você." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { aba?: "video" | "legendas" } => (search["aba"] === "video" || search["aba"] === "legendas" ? { aba: search["aba"] } : {}),
  component: EstudioPage,
});

function EstudioPage() {
  const { aba } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 border-b pb-3" role="tablist" aria-label="Modo do Estúdio">
        <Button role="tab" aria-selected={!aba} variant={!aba ? "default" : "ghost"}  onClick={() => navigate({ to: ".", search: {} })}>Posts e carrosséis</Button>
        <Button role="tab" aria-selected={aba === "video"} variant={aba === "video" ? "default" : "ghost"}  onClick={() => navigate({ to: ".", search: { aba: "video" } })}>Kit de vídeo (CapCut)</Button>
        <Button role="tab" aria-selected={aba === "legendas"} variant={aba === "legendas" ? "default" : "ghost"} onClick={() => navigate({ to: ".", search: { aba: "legendas" } })}>Legendas dinâmicas</Button>
      </div>
      <div hidden={aba !== "video"}>
        <div className="space-y-6">
          <div>
            <h1 className="text-4xl text-primary">Kit de vídeo para o CapCut</h1>
            
          </div>
          <CapCutKit />
        </div>
      </div>
      <div hidden={aba !== "legendas"}><SubtitleStudio /></div>
      <div hidden={!!aba}><Estudio /></div>
    </div>
  );
}

type Kind = "movie" | "tv" | "person";
type Result = { id: number; kind: Kind; name: string; detail: string | null; image: string | null };
type Photo = { path: string; kind: string; width: number; height: number };
type Slide = { image: string | null; title: string; text: string; nota?: string; photoText?: PhotoTextSettings };
type Modelo = "manchete" | "faixa" | "moldura" | "revista" | "polaroid" | "dividido" | "letreiro" | "minimal"
  | "revista-pop" | "revista-indie" | "revista-tabloide" | "dividido-horizontal" | "dividido-diagonal" | "dividido-versus"
  | "critica-nota" | "critica-veredito" | "critica-citacao" | PhotoModel;
type Fonte = "marca" | "hype" | "editorial" | "letreiro" | "poppins" | "montserrat" | "spartan" | "oswald" | "archivo" | "serif";
const FONTES: Record<Fonte, { label: string; title: string; body: string; upper: boolean; weight?: number }> = {
  marca: { label: "Clássico / Marca", title: "Shrikhand, serif", body: "'DM Sans', sans-serif", upper: false },
  hype: { label: "Hype / Manchete", title: "Anton, sans-serif", body: "'Plus Jakarta Sans', sans-serif", upper: true },
  editorial: { label: "Editorial Pop", title: "Syne, sans-serif", body: "'Plus Jakarta Sans', sans-serif", upper: false },
  letreiro: { label: "Letreiro", title: "'Bebas Neue', sans-serif", body: "'DM Sans', sans-serif", upper: true },
  poppins: { label: "Poppins", title: "'Poppins', sans-serif", body: "'Poppins', sans-serif", upper: false, weight: 700 },
  montserrat: { label: "Montserrat", title: "'Montserrat', sans-serif", body: "'Montserrat', sans-serif", upper: false, weight: 800 },
  spartan: { label: "League Spartan", title: "'League Spartan', sans-serif", body: "'Plus Jakarta Sans', sans-serif", upper: false, weight: 700 },
  oswald: { label: "Oswald", title: "'Oswald', sans-serif", body: "'DM Sans', sans-serif", upper: true, weight: 600 },
  archivo: { label: "Archivo", title: "'Archivo', sans-serif", body: "'Archivo', sans-serif", upper: false, weight: 700 },
  serif: { label: "DM Serif Display", title: "'DM Serif Display', serif", body: "'Plus Jakarta Sans', sans-serif", upper: false },
};
type Ajustes = { fonte: Fonte; tituloEscala: number; textoEscala: number; alinhamento: "left" | "center" | "right"; caixaAlta: boolean };
type Formato = "retrato" | "quadrado" | "stories" | "paisagem";
const FORMATOS: Record<Formato, { label: string; h: number }> = {
  retrato: { label: "Feed 4:5", h: 1350 }, quadrado: { label: "Quadrado 1:1", h: 1080 }, stories: { label: "Stories/Reels 9:16", h: 1920 }, paisagem: { label: "Capa/X 16:9", h: 608 },
};
type Paleta = "oficial" | "musica" | "amarelo" | "turquesa";

const IMG = (path: string, size = "w342") => (path.startsWith("http") ? path : `https://image.tmdb.org/t/p/${size}${path}`);
const PALETAS: Record<Paleta, { label: string; main: string; accent: string; mainText: string; accentText: string; tag: string }> = {
  oficial: { label: "Laranja + amarelo", main: "bg-primary", accent: "bg-amarelo", mainText: "text-primary", accentText: "text-amarelo", tag: "Cinema & Séries" },
  musica: { label: "Magenta + turquesa", main: "bg-magenta", accent: "bg-turquesa", mainText: "text-magenta", accentText: "text-turquesa", tag: "Música" },
  amarelo: { label: "Amarelo + laranja", main: "bg-amarelo", accent: "bg-primary", mainText: "text-amarelo", accentText: "text-primary", tag: "Cinema & Séries" },
  turquesa: { label: "Turquesa + magenta", main: "bg-turquesa", accent: "bg-magenta", mainText: "text-turquesa", accentText: "text-magenta", tag: "Música" },
};
const MODELOS: { id: Modelo; label: string; hint: string }[] = [
  ...PHOTO_MODELS,
  { id: "manchete", label: "Manchete", hint: "Foto inteira, título por cima" },
  { id: "faixa", label: "Faixa", hint: "Foto em cima, bloco de cor embaixo" },
  { id: "moldura", label: "Moldura", hint: "Fundo colorido, foto emoldurada" },
  { id: "revista", label: "Capa de revista", hint: "Logo grande no topo, chamadas laterais" },
  { id: "polaroid", label: "Polaroid", hint: "Foto inclinada com fita, legenda manuscrita" },
  { id: "dividido", label: "Dividido", hint: "Metade foto, metade texto lado a lado" },
  { id: "letreiro", label: "Letreiro", hint: "Título gigante atrás, foto em recorte" },
  { id: "minimal", label: "Crítica", hint: "Fundo branco, citação e nota em destaque" },
  { id: "revista-pop", label: "Revista Pop", hint: "Faixa de cor no topo, código de barras" },
  { id: "revista-indie", label: "Revista Indie", hint: "Moldura branca, título pequeno e elegante" },
  { id: "revista-tabloide", label: "Tabloide", hint: "Chamadas inclinadas e selos estourados" },
  { id: "dividido-horizontal", label: "Dividido em cima/baixo", hint: "Foto em cima, texto embaixo com corte reto" },
  { id: "dividido-diagonal", label: "Dividido diagonal", hint: "Corte inclinado entre foto e cor" },
  { id: "dividido-versus", label: "Hype x Crítica", hint: "Dois lados: o hype e a crítica" },
  { id: "critica-nota", label: "Crítica com nota", hint: "Nota gigante ao lado da foto" },
  { id: "critica-veredito", label: "Veredito", hint: "Termômetro do hype à crítica" },
  { id: "critica-citacao", label: "Citação", hint: "Frase grande em fundo de cor" },
];
const FAMILIAS: { label: string; ids: Modelo[] }[] = [
  { label: "Carrosséis fotográficos", ids: PHOTO_MODELS.map((m) => m.id) },
  { label: "Clássicos", ids: ["manchete", "faixa", "moldura", "polaroid", "letreiro"] },
  { label: "Capa de revista", ids: ["revista", "revista-pop", "revista-indie", "revista-tabloide"] },
  { label: "Dividido", ids: ["dividido", "dividido-horizontal", "dividido-diagonal", "dividido-versus"] },
  { label: "Crítica", ids: ["minimal", "critica-nota", "critica-veredito", "critica-citacao"] },
];
const PADRAO: Ajustes = { fonte: "marca", tituloEscala: 1, textoEscala: 1, alinhamento: "left", caixaAlta: false };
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
  const [aj, setAj] = useState<Ajustes>(PADRAO);
  const setA = (patch: Partial<Ajustes>) => setAj((a) => ({ ...a, ...patch }));
  const [exporting, setExporting] = useState(false);
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const previewRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);
  useEffect(() => {
    const node = previewRef.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => { if (entry) setScale(entry.contentRect.width / 1080); });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const slide = slides[current] ?? { image: null, title: "", text: "" };
  const update = (patch: Partial<Slide>) => setSlides((s) => s.map((x, i) => (i === current ? { ...x, ...patch } : x)));
  const updatePhotoText = (patch: PhotoTextSettings) => update({ photoText: { ...slide.photoText, ...patch } });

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
      await document.fonts.ready;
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,432px)]">
        <section className="min-w-0 space-y-5 border-t pt-5">
          <div>
            <p className="mb-2 font-semibold">Direção de arte ({MODELOS.length} modelos para testar)</p>
            {FAMILIAS.map((f) => (
              <div key={f.label} className="mb-3">
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">{f.label}</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {MODELOS.filter((m) => f.ids.includes(m.id)).map((m) => (
                    <Button variant="outline" key={m.id} aria-pressed={modelo === m.id} onClick={() => { setModelo(m.id); if (isPhotoModel(m.id)) { setA({ fonte: "montserrat", caixaAlta: false }); setSlides((s) => s.map(({ photoText, ...rest }) => ({ ...rest, photoText: { ...(photoText ?? {}), titlePosition: PHOTO_MODELS.find((p) => p.id === m.id)?.title ?? { x: 6, y: 68 }, textPosition: PHOTO_MODELS.find((p) => p.id === m.id)?.text ?? { x: 6, y: 83 } } }))); } }} className={cn("h-auto min-h-24 flex-col items-start whitespace-normal rounded-lg border-2 p-3 text-left", modelo === m.id ? "border-primary bg-accent" : "border-border")}>
                      <p className="font-semibold">{m.label}</p>
                      <p className="text-xs text-muted-foreground">{m.hint}</p>
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-3 rounded-2xl border p-4">
            <div className="flex items-center justify-between">
              <p className="font-semibold">Editar modelo</p>
              <Button size="sm" variant="ghost" onClick={() => setAj(PADRAO)}>Restaurar</Button>
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold">Estilo de fonte</p>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(FONTES) as Fonte[]).map((f) => (
                  <Button variant="outline" key={f} aria-pressed={aj.fonte === f} onClick={() => setA({ fonte: f, caixaAlta: FONTES[f].upper })} style={{ fontFamily: FONTES[f].title }}
                    className={cn("rounded-lg border-2 px-3 py-1.5 text-sm", aj.fonte === f ? "border-foreground" : "border-border")}>
                    {FONTES[f].label}
                  </Button>
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="tit-esc">Tamanho do título ({Math.round(aj.tituloEscala * 100)}%)</Label>
                <input id="tit-esc" type="range" min={0.6} max={1.6} step={0.05} value={aj.tituloEscala} onChange={(e) => setA({ tituloEscala: Number(e.target.value) })} className="mt-2 w-full accent-[var(--primary)]" />
              </div>
              <div>
                <Label htmlFor="txt-esc">Tamanho do texto ({Math.round(aj.textoEscala * 100)}%)</Label>
                <input id="txt-esc" type="range" min={0.6} max={1.6} step={0.05} value={aj.textoEscala} onChange={(e) => setA({ textoEscala: Number(e.target.value) })} className="mt-2 w-full accent-[var(--primary)]" />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex gap-1">
                {([["left", "Esquerda", AlignLeft], ["center", "Centro", AlignCenter], ["right", "Direita", AlignRight]] as const).map(([v, l, Icon]) => (
                  <Button variant="outline" size="icon" aria-label={l} title={l} aria-pressed={aj.alinhamento === v} key={v} onClick={() => setA({ alinhamento: v })} className={cn("border-2", aj.alinhamento === v ? "border-foreground" : "border-border")}><Icon className="h-4 w-4" /></Button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Switch id="caixa" checked={aj.caixaAlta} onCheckedChange={(v) => setA({ caixaAlta: v })} />
                <Label htmlFor="caixa">Título em caixa alta</Label>
              </div>
            </div>
          </div>
          {isPhotoModel(modelo) && <div className="space-y-3 border-t pt-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold">Texto livre · slide {current + 1}</p>
              <Button variant="ghost" size="icon" aria-label="Restaurar posições do texto" title="Restaurar posições do texto" onClick={() => { const { titlePosition: _title, textPosition: _text, ...rest } = slide.photoText ?? {}; update({ photoText: rest }); }}><RotateCcw className="h-4 w-4" /></Button>
            </div>
            <Label htmlFor="text-width">Largura das caixas ({slide.photoText?.textWidth ?? (modelo === "foto-lateral" ? 32 : 82)}%)</Label>
            <input id="text-width" type="range" min={20} max={90} value={slide.photoText?.textWidth ?? (modelo === "foto-lateral" ? 32 : 82)} onChange={(e) => updatePhotoText({ textWidth: Number(e.target.value) })} className="w-full accent-[var(--primary)]" />
            <div className="flex flex-wrap gap-4">
              <div><p className="mb-2 text-sm font-semibold">Cor do texto</p><div className="flex flex-wrap gap-1">{([['auto', 'Automática'], ['light', 'Claro'], ['dark', 'Escuro']] as const).map(([value, label]) => <Button key={value} variant={(slide.photoText?.textTone ?? "auto") === value ? "secondary" : "outline"} size="sm" onClick={() => updatePhotoText({ textTone: value })}>{label}</Button>)}</div></div>
              <div><p className="mb-2 text-sm font-semibold">Fundo do texto</p><div className="flex flex-wrap gap-1">{([['none', 'Sem fundo'], ['paper', 'Branco'], ['color', 'Cor principal']] as const).map(([value, label]) => <Button key={value} variant={(slide.photoText?.textBacking ?? (modelo === "foto-marcador" ? "color" : "none")) === value ? "secondary" : "outline"} size="sm" onClick={() => updatePhotoText({ textBacking: value })}>{label}</Button>)}</div></div>
            </div>
          </div>}
          <div className="flex flex-wrap gap-4">
            <div>
              <p className="mb-2 text-sm font-semibold">Cores</p>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(PALETAS) as Paleta[]).map((p) => (
                  <Button variant="outline" key={p} aria-pressed={paleta === p} onClick={() => { setPaleta(p); setTag(PALETAS[p].tag); }} className={cn("flex items-center gap-2 rounded-lg border-2 px-3 py-1.5 text-sm", paleta === p ? "border-foreground" : "border-border")}>
                    <span className={cn("h-4 w-4 rounded-full", PALETAS[p].main)} />
                    <span className={cn("-ml-3 h-4 w-4 rounded-full", PALETAS[p].accent)} />
                    {PALETAS[p].label}
                  </Button>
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
            {modelo.startsWith("critica") || modelo === "dividido-versus" ? (
              <div>
                <Label htmlFor="nota">{modelo === "dividido-versus" ? "Lado da crítica" : modelo === "critica-veredito" ? "Veredito (0 a 10)" : "Nota"}</Label>
                <Input id="nota" value={slide.nota ?? ""} onChange={(e) => update({ nota: e.target.value })} maxLength={80} className="mt-1" placeholder={modelo === "dividido-versus" ? "Ex.: Roteiro fraco no 3º ato" : "Ex.: 8,5"} />
              </div>
            ) : null}
            {!slide.image && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><ImageIcon className="h-4 w-4" /> Busque acima e clique numa foto para colocá-la neste slide.</p>
            )}
          </div>

          <Button onClick={() => void download()} disabled={exporting} className="w-full">
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {slides.length > 1 ? `Baixar carrossel (${slides.length} imagens)` : "Baixar post"}
          </Button>
        </section>

        <section className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <p className="mb-2 text-sm font-semibold text-muted-foreground">Prévia do slide {current + 1}</p>
          <div ref={previewRef} data-testid="studio-preview" className="w-full max-w-[432px] overflow-hidden rounded-lg shadow-lg" style={{ aspectRatio: `1080 / ${H}` }}>
            <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
              <SlideArt slide={slide} index={current} total={slides.length} modelo={modelo} paleta={paleta} tag={tag} marca={marca} height={H} aj={aj} onPhotoTextChange={updatePhotoText} />
            </div>
          </div>
        </section>
      </div>

      <SeoPanel slides={slides} citados={citados} />

      {/* Full-size copies used only for exporting the PNGs. */}
      <div aria-hidden className="pointer-events-none fixed -left-[10000px] top-0">
        {slides.map((s, i) => (
          <div key={i} ref={(el) => { refs.current[i] = el; }}>
            <SlideArt slide={s} index={i} total={slides.length} modelo={modelo} paleta={paleta} tag={tag} marca={marca} height={H} aj={aj} />
          </div>
        ))}
      </div>
    </div>
  );
}

function SlideArt({ slide, index, total, modelo, paleta, tag, marca, height, aj, onPhotoTextChange }: { slide: Slide; index: number; total: number; modelo: Modelo; paleta: Paleta; tag: string; marca: boolean; height: number; aj: Ajustes; onPhotoTextChange?: (patch: PhotoTextSettings) => void }) {
  const F = FONTES[aj.fonte];
  const p = PALETAS[paleta];
  const mainForeground = paleta === "amarelo" || paleta === "turquesa" ? "text-tinta" : "text-primary-foreground";
  const cover = index === 0;
  const photo = slide.image ? (
    <img src={IMG(slide.image, "original")} crossOrigin="anonymous" alt="" className="h-full w-full object-cover" />
  ) : (
    <div className="flex h-full w-full items-center justify-center bg-muted text-5xl text-muted-foreground">sem foto</div>
  );
  const tituloBase = (cover ? 92 : 68) * (F.upper ? 1.15 : 1);
  const mkTitle = (base = tituloBase) => (
    <h2 className="leading-[1.02]" style={{ fontFamily: F.title, fontSize: base * aj.tituloEscala, textAlign: aj.alinhamento, textTransform: aj.caixaAlta ? "uppercase" : "none", fontWeight: F.weight ?? (aj.fonte === "editorial" ? 800 : 400), letterSpacing: 0 }}>
      {slide.title || (cover ? "Sua manchete aqui" : "")}
    </h2>
  );
  const mkText = (base = 36) => slide.text ? <p className="mt-6 font-medium leading-snug" style={{ fontFamily: F.body, fontSize: base * aj.textoEscala, textAlign: aj.alinhamento }}>{slide.text}</p> : null;
  const title = mkTitle();
  const text = mkText();
  const nota = slide.nota || "8,5";
  const notaNum = Math.max(0, Math.min(10, Number.parseFloat(nota.replace(",", ".")) || 0));
  const selo = tag ? <span className={cn("inline-block rounded-full px-7 py-3 text-[30px] font-bold uppercase tracking-wider text-tinta", p.accent)}>{tag}</span> : null;
  const footer = (
    <div className="absolute bottom-10 right-12 flex items-center gap-6 text-[28px] font-semibold">
      {total > 1 && <span>{index + 1}/{total}</span>}
      {marca && <span className="font-display text-[34px]">Entre o Hype e a Crítica</span>}
    </div>
  );

  return (
    <div className="relative overflow-hidden bg-background font-sans" style={{ width: 1080, height }}>
      {isPhotoModel(modelo) && <PhotoCarouselArt model={modelo} photo={photo} title={slide.title} text={slide.text} height={height} main={p.main} accent={p.accent} tag={tag} footer={footer} font={{ title: F.title, body: F.body, weight: F.weight ?? (aj.fonte === "editorial" ? 800 : 400) }} titleScale={aj.tituloEscala} textScale={aj.textoEscala} align={aj.alinhamento} upper={aj.caixaAlta} settings={slide.photoText ?? {}} {...(onPhotoTextChange ? { onChange: onPhotoTextChange } : {})} />}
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
          <div className={cn("absolute inset-x-0 bottom-0 p-16 pb-24", mainForeground, p.main)} style={{ top: height * 0.6 }}>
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
          <div className={cn("absolute inset-0 flex flex-col p-14 pb-24", mainForeground)}>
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
          <div className={cn("absolute inset-y-0 right-0 flex w-1/2 flex-col justify-center p-12 pb-24", mainForeground, p.main)}>
            <div className="mb-8">{selo}</div>
            <div>{mkTitle(64 * (F.upper ? 1.15 : 1))}{mkText(30)}</div>
          </div>
          <div className="text-primary-foreground">{footer}</div>
        </>
      )}
      {modelo === "letreiro" && (
        <>
          <div className={cn("absolute inset-0", p.main)} />
          <p className={cn("absolute inset-x-0 top-10 break-words px-8 text-center font-display text-[190px] uppercase leading-[0.85] opacity-90", p.accentText)}>{slide.title.split(" ").slice(0, 3).join(" ") || "Hype"}</p>
          <div className="absolute inset-x-24 bottom-[30%] top-[30%] overflow-hidden rounded-t-full border-[10px] border-background shadow-2xl">{photo}</div>
          <div className={cn("absolute inset-x-0 bottom-0 p-14 pb-24 text-center", mainForeground)}>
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
      {modelo === "revista-pop" && (
        <>
          <div className="absolute inset-0">{photo}</div>
          <div className={cn("absolute inset-x-0 top-0 flex items-end justify-between px-12 pb-4 pt-10", p.main)}>
            <p className={cn("font-display text-[110px] leading-none", mainForeground)}>Entre o Hype</p>
            <p className="pb-3 text-[24px] font-black uppercase text-tinta">nº {String(index + 1).padStart(2, "0")}</p>
          </div>
          <div className="absolute left-12 top-[230px] flex flex-col gap-3">
            {selo}
            <span className="w-fit bg-background px-4 py-1 text-[26px] font-black uppercase text-tinta">especial</span>
          </div>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-tinta to-transparent p-14 pb-28 pt-40 text-primary-foreground">{title}{text}</div>
          <div className="absolute bottom-10 left-12 flex h-16 items-end gap-[3px] bg-background p-2">
            {[3,1,2,1,3,2,1,1,3,1,2,3,1,2].map((w, i) => <span key={i} className="h-full bg-tinta" style={{ width: w * 2 }} />)}
          </div>
          <div className="text-primary-foreground">{footer}</div>
        </>
      )}
      {modelo === "revista-indie" && (
        <>
          <div className="absolute inset-0 flex flex-col bg-background p-12 pb-24 text-tinta">
            <div className="flex items-baseline justify-between border-b-4 border-tinta pb-4">
              <p className="font-display text-[64px] leading-none">Entre o Hype</p>
              <p className="text-[22px] font-bold uppercase tracking-[0.3em]">{tag}</p>
            </div>
            <div className="mt-8 min-h-0 flex-1 overflow-hidden">{photo}</div>
            <div className="mt-8">{mkTitle(tituloBase * 0.7)}{mkText(30)}</div>
          </div>
          <div className={cn("absolute right-0 top-0 h-full w-4", p.main)} />
          <div className="text-tinta">{footer}</div>
        </>
      )}
      {modelo === "revista-tabloide" && (
        <>
          <div className="absolute inset-0">{photo}</div>
          <div className="absolute inset-0 bg-tinta/25" />
          <p className={cn("absolute left-10 top-8 font-display text-[130px] leading-none [text-shadow:0_6px_0_rgb(0_0_0/0.35)]", p.accentText)}>Entre o Hype</p>
          <div className={cn("absolute right-10 top-[200px] flex h-56 w-56 rotate-12 items-center justify-center rounded-full text-center text-[40px] font-black uppercase leading-none text-tinta shadow-2xl", p.accent)}>bomba!</div>
          <div className="absolute inset-x-10 bottom-28 text-primary-foreground">
            <div className={cn("-rotate-2 px-8 py-6 shadow-2xl", p.main, mainForeground)}>{title}</div>
            {slide.text && <div className="ml-10 mt-4 inline-block rotate-1 bg-background px-6 py-3 text-tinta">{mkText(32)}</div>}
          </div>
          <div className="text-primary-foreground">{footer}</div>
        </>
      )}
      {modelo === "dividido-horizontal" && (
        <>
          <div className="absolute inset-x-0 top-0" style={{ height: height * 0.5 }}>{photo}</div>
          <div className={cn("absolute inset-x-0 h-3", p.accent)} style={{ top: height * 0.5 }} />
          <div className="absolute inset-x-0 bottom-0 flex flex-col justify-center bg-background p-14 pb-24 text-tinta" style={{ top: height * 0.5 + 12 }}>
            <div className="mb-6">{selo}</div>
            {title}{text}
          </div>
          <div className="text-tinta">{footer}</div>
        </>
      )}
      {modelo === "dividido-diagonal" && (
        <>
          <div className="absolute inset-0">{photo}</div>
          <div className={cn("absolute inset-0", p.main)} style={{ clipPath: "polygon(0 58%, 100% 40%, 100% 100%, 0 100%)" }} />
          <div className={cn("absolute inset-0", p.accent)} style={{ clipPath: "polygon(0 56%, 100% 38%, 100% 40%, 0 58%)" }} />
          <div className={cn("absolute inset-x-0 bottom-0 p-14 pb-24", mainForeground)} style={{ top: height * 0.6 }}>
            <div className="mb-6">{selo}</div>
            {title}{text}
          </div>
          <div className="text-primary-foreground">{footer}</div>
        </>
      )}
      {modelo === "dividido-versus" && (
        <>
          <div className="absolute inset-x-0 top-0" style={{ height: height * 0.45 }}>{photo}</div>
          <div className="absolute inset-x-0 bottom-0 grid grid-cols-2" style={{ top: height * 0.45 }}>
            <div className={cn("flex flex-col p-10 pb-24", mainForeground, p.main)}>
              <p className="font-display text-[72px] leading-none">Hype</p>
              <div className="mt-4">{mkTitle(54)}</div>
            </div>
            <div className={cn("flex flex-col p-10 pb-24 text-tinta", p.accent)}>
              <p className="font-display text-[72px] leading-none">Crítica</p>
              <p className="mt-4 font-bold leading-tight" style={{ fontFamily: F.body, fontSize: 44 * aj.textoEscala, textAlign: aj.alinhamento }}>{slide.nota || slide.text || "O outro lado"}</p>
            </div>
          </div>
          <div className="absolute left-1/2 flex h-28 w-28 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-background font-display text-[48px] text-tinta shadow-2xl" style={{ top: height * 0.45 }}>x</div>
          <div className="text-tinta">{footer}</div>
        </>
      )}
      {modelo === "critica-nota" && (
        <>
          <div className="absolute inset-0 flex flex-col bg-background p-14 pb-24 text-tinta">
            <div>{selo}</div>
            <div className="mt-8 flex min-h-0 flex-1 gap-8">
              <div className="min-h-0 w-[55%] overflow-hidden rounded-[32px]">{photo}</div>
              <div className="flex flex-1 flex-col items-center justify-center">
                <p className={cn("font-display text-[200px] leading-none", p.mainText)}>{nota}</p>
                <p className="text-[28px] font-bold uppercase tracking-[0.3em]">nota</p>
              </div>
            </div>
            <div className="mt-8">{title}{text}</div>
          </div>
          <div className={cn("absolute inset-x-0 bottom-0 h-4", p.main)} />
          <div className="text-tinta">{footer}</div>
        </>
      )}
      {modelo === "critica-veredito" && (
        <>
          <div className="absolute inset-x-0 top-0" style={{ height: height * 0.5 }}>{photo}</div>
          <div className="absolute inset-x-0 bottom-0 flex flex-col bg-background p-14 pb-24 text-tinta" style={{ top: height * 0.5 }}>
            <div className="flex items-center justify-between text-[28px] font-black uppercase"><span className={p.mainText}>Hype</span><span>Crítica</span></div>
            <div className="relative mt-3 h-8 rounded-full bg-muted">
              <div className={cn("absolute inset-y-0 left-0 rounded-full", p.main)} style={{ width: `${notaNum * 10}%` }} />
              <div className={cn("absolute -top-4 h-16 w-16 -translate-x-1/2 rounded-full border-8 border-background shadow-lg", p.accent)} style={{ left: `${notaNum * 10}%` }} />
            </div>
            <div className="mt-10">{mkTitle(tituloBase * 0.8)}{mkText(32)}</div>
          </div>
          <div className="text-tinta">{footer}</div>
        </>
      )}
      {modelo === "critica-citacao" && (
        <>
          <div className={cn("absolute inset-0", p.main)} />
          <div className={cn("absolute inset-0 flex flex-col p-16 pb-24", mainForeground)}>
            <p className={cn("font-display text-[260px] leading-[0.6]", p.accentText)}>“</p>
            <div className="mt-6">{title}</div>
            <div className="mt-auto flex items-center gap-6">
              <div className="h-40 w-40 shrink-0 overflow-hidden rounded-full border-8 border-background">{photo}</div>
              <div>{selo}{mkText(30)}</div>
            </div>
          </div>
          <div className="text-primary-foreground">{footer}</div>
        </>
      )}
    </div>
  );
}
