import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import JSZip from "jszip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toPng } from "html-to-image";
import { toast } from "sonner";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Pal = { a: string; b: string; ink: string; label: string };
const PALETAS = {
  oficial: { a: "var(--kit-orange)", b: "var(--kit-yellow)", ink: "var(--kit-ink)", label: "Laranja + amarelo" },
  amarelo: { a: "var(--kit-yellow)", b: "var(--kit-orange)", ink: "var(--kit-ink)", label: "Amarelo + laranja" },
  musica: { a: "var(--kit-magenta)", b: "var(--kit-turquoise)", ink: "var(--kit-ink)", label: "Magenta + turquesa" },
  turquesa: { a: "var(--kit-turquoise)", b: "var(--kit-magenta)", ink: "var(--kit-ink)", label: "Turquesa + magenta" },
  mono: { a: "var(--kit-ink)", b: "var(--kit-orange)", ink: "var(--kit-paper)", label: "Preto + laranja" },
} satisfies Record<string, Pal>;
type PalKey = keyof typeof PALETAS;

const SH = "'Shrikhand', cursive";
const AN = "'Anton', sans-serif";
const BB = "'Bebas Neue', sans-serif";
const JK = "'Plus Jakarta Sans', sans-serif";
const SY = "'Syne', sans-serif";
const PO = "'Poppins', sans-serif";

type Txt = { nome: string; funcao: string; handle: string; titulo: string; sticker: string };
type Item = { id: string; label: string; w: number; h: number; render: (p: Pal, t: Txt) => ReactNode };

// ---------------- Lower thirds (element-only PNG, position it in CapCut) ----------------
const LOWER: Item[] = [
  { id: "lt-oficial", label: "Oficial Hype", w: 1000, h: 260, render: (p, t) => (
    <div style={{ position: "absolute", left: 20, bottom: 30 }}>
      <div style={{ background: p.a, color: p.a === "var(--kit-yellow)" || p.a === "var(--kit-turquoise)" ? "var(--kit-ink)" : "var(--kit-paper)", fontFamily: "var(--kit-title-font)", fontSize: 84, padding: "6px 40px 18px", borderRadius: 20, display: "inline-block" }}>{t.nome}</div>
      <div style={{ background: p.b, color: p.ink, fontFamily: JK, fontWeight: 800, fontSize: 40, padding: "10px 28px", marginLeft: 40, marginTop: -14, borderRadius: 12, display: "table" }}>{t.funcao}</div>
    </div>)},
  { id: "lt-barra", label: "Barra lateral", w: 1000, h: 240, render: (p, t) => (
    <div style={{ position: "absolute", left: 20, bottom: 30, display: "flex", gap: 24, alignItems: "stretch" }}>
      <div style={{ width: 18, background: p.a, borderRadius: 9 }} />
      <div><div style={{ fontFamily: "var(--kit-title-font)", fontSize: 96, color: "var(--kit-paper)", lineHeight: 1, textTransform: "uppercase", textShadow: "0 4px 18px var(--kit-shadow-strong)" }}>{t.nome}</div>
        <div style={{ fontFamily: JK, fontWeight: 700, fontSize: 40, color: p.b, textShadow: "0 3px 12px var(--kit-shadow-strong)" }}>{t.funcao}</div></div>
    </div>)},
  { id: "lt-plantao", label: "Plantão / Urgente", w: 1000, h: 240, render: (p, t) => (
    <div style={{ position: "absolute", left: 20, bottom: 30, width: 940 }}>
      <div style={{ background: "var(--kit-alert)", color: "var(--kit-paper)", fontFamily: AN, fontSize: 40, padding: "6px 20px", display: "inline-block", letterSpacing: 2 }}>URGENTE</div>
      <div style={{ background: "var(--kit-paper)", color: "var(--kit-ink)", fontFamily: AN, fontSize: 72, padding: "8px 24px", textTransform: "uppercase", borderLeft: `16px solid ${p.a}` }}>{t.nome}</div>
      <div style={{ background: p.a, color: p.a === "var(--kit-yellow)" || p.a === "var(--kit-turquoise)" ? "var(--kit-ink)" : "var(--kit-paper)", fontFamily: JK, fontWeight: 800, fontSize: 34, padding: "8px 24px" }}>{t.funcao}</div>
    </div>)},
  { id: "lt-editorial", label: "Editorial minimalista", w: 1000, h: 220, render: (p, t) => (
    <div style={{ position: "absolute", left: 20, bottom: 30, background: "var(--kit-paper)", padding: "22px 36px", borderRadius: 4, boxShadow: "0 10px 30px var(--kit-shadow-soft)" }}>
      <div style={{ fontFamily: "var(--kit-title-font)", fontWeight: 800, fontSize: 64, color: "var(--kit-ink)", lineHeight: 1 }}>{t.nome}</div>
      <div style={{ height: 6, width: 120, background: p.a, margin: "14px 0" }} />
      <div style={{ fontFamily: JK, fontWeight: 600, fontSize: 32, color: "var(--kit-muted)", textTransform: "uppercase", letterSpacing: 4 }}>{t.funcao}</div>
    </div>)},
  { id: "lt-neon", label: "Neon (música)", w: 1000, h: 240, render: (p, t) => (
    <div style={{ position: "absolute", left: 30, bottom: 40, border: `6px solid ${p.b}`, borderRadius: 24, padding: "14px 36px", boxShadow: `0 0 30px ${p.b}, inset 0 0 20px ${p.b}`, background: "var(--kit-glass)" }}>
      <div style={{ fontFamily: SH, fontSize: 76, color: p.a, textShadow: `0 0 18px ${p.a}` }}>{t.nome}</div>
      <div style={{ fontFamily: PO, fontWeight: 700, fontSize: 34, color: "var(--kit-paper)" }}>{t.funcao}</div>
    </div>)},
  { id: "lt-gamer", label: "Gamer / Geek", w: 1000, h: 240, render: (p, t) => (
    <div style={{ position: "absolute", left: 20, bottom: 30 }}>
      <div style={{ background: p.a, color: p.a === "var(--kit-yellow)" || p.a === "var(--kit-turquoise)" ? "var(--kit-ink)" : "var(--kit-paper)", fontFamily: BB, fontSize: 96, padding: "4px 70px 0 30px", clipPath: "polygon(0 0,100% 0,92% 100%,0 100%)", lineHeight: 1.05 }}>{t.nome}</div>
      <div style={{ background: "var(--kit-ink)", color: p.b, fontFamily: BB, fontSize: 46, padding: "4px 60px 4px 30px", clipPath: "polygon(0 0,96% 0,100% 100%,0 100%)", display: "inline-block", letterSpacing: 3 }}>▶ {t.funcao}</div>
    </div>)},
  { id: "lt-pilula", label: "Pílula com @", w: 1000, h: 180, render: (p, t) => (
    <div style={{ position: "absolute", left: 20, bottom: 30, display: "flex", alignItems: "center", background: "var(--kit-paper)", borderRadius: 999, padding: 10, paddingRight: 44, boxShadow: "0 8px 24px var(--kit-shadow-soft)" }}>
      <div style={{ width: 100, height: 100, borderRadius: 999, background: p.a, color: p.a === "var(--kit-yellow)" || p.a === "var(--kit-turquoise)" ? "var(--kit-ink)" : "var(--kit-paper)", fontFamily: SH, fontSize: 52, display: "grid", placeItems: "center" }}>{t.nome.slice(0, 1)}</div>
      <div style={{ marginLeft: 22 }}><div style={{ fontFamily: JK, fontWeight: 800, fontSize: 44, color: "var(--kit-ink)", lineHeight: 1.1 }}>{t.nome}</div>
        <div style={{ fontFamily: JK, fontWeight: 600, fontSize: 30, color: p.a === "var(--kit-ink)" ? "var(--kit-orange)" : p.a }}>{t.handle}</div></div>
    </div>)},
  { id: "lt-revista", label: "Capa de revista", w: 1000, h: 260, render: (p, t) => (
    <div style={{ position: "absolute", left: 20, bottom: 30 }}>
      <div style={{ fontFamily: JK, fontWeight: 800, fontSize: 28, color: p.ink, background: p.b, display: "inline-block", padding: "4px 14px", letterSpacing: 4 }}>EXCLUSIVO</div>
      <div style={{ fontFamily: SY, fontWeight: 800, fontSize: 110, color: "var(--kit-paper)", lineHeight: .95, WebkitTextStroke: `3px ${p.a}`, textShadow: `6px 6px 0 ${p.a}` }}>{t.nome}</div>
      <div style={{ fontFamily: JK, fontStyle: "italic", fontWeight: 700, fontSize: 36, color: "var(--kit-paper)", textShadow: "0 3px 10px var(--kit-shadow-strong)" }}>— {t.funcao}</div>
    </div>)},
  { id: "lt-sticker", label: "Etiqueta inclinada", w: 1000, h: 280, render: (p, t) => (
    <div style={{ position: "absolute", left: 60, bottom: 60, transform: "rotate(-4deg)" }}>
      <div style={{ background: p.b, color: p.ink, fontFamily: SH, fontSize: 80, padding: "4px 36px 16px", border: "6px solid var(--kit-ink)", boxShadow: "10px 10px 0 var(--kit-ink)", borderRadius: 14 }}>{t.nome}</div>
      <div style={{ background: "var(--kit-ink)", color: "var(--kit-paper)", fontFamily: JK, fontWeight: 800, fontSize: 34, padding: "8px 22px", display: "inline-block", marginTop: 18, transform: "rotate(3deg)" }}>{t.funcao}</div>
    </div>)},
  { id: "lt-dupla", label: "Debate (dois nomes)", w: 1000, h: 220, render: (p, t) => (
    <div style={{ position: "absolute", left: 20, right: 20, bottom: 30, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <div style={{ background: p.a, color: p.a === "var(--kit-yellow)" || p.a === "var(--kit-turquoise)" ? "var(--kit-ink)" : "var(--kit-paper)", fontFamily: AN, fontSize: 56, padding: "10px 30px", borderRadius: 14, textTransform: "uppercase" }}>{t.nome}</div>
      <div style={{ fontFamily: SH, fontSize: 70, color: "var(--kit-paper)", textShadow: "0 4px 14px var(--kit-shadow-strong)" }}>x</div>
      <div style={{ background: p.b, color: p.ink, fontFamily: AN, fontSize: 56, padding: "10px 30px", borderRadius: 14, textTransform: "uppercase" }}>{t.funcao}</div>
    </div>)},
  { id: "lt-tema", label: "Tema do quadro", w: 1000, h: 220, render: (p, t) => (
    <div style={{ position: "absolute", left: 20, bottom: 30, display: "flex", alignItems: "stretch", borderRadius: 16, overflow: "hidden", boxShadow: "0 8px 24px var(--kit-shadow-soft)" }}>
      <div style={{ background: p.a, color: p.a === "var(--kit-yellow)" || p.a === "var(--kit-turquoise)" ? "var(--kit-ink)" : "var(--kit-paper)", fontFamily: SH, fontSize: 46, padding: "20px 26px", display: "flex", alignItems: "center" }}>Hype</div>
      <div style={{ background: "var(--kit-paper)", color: "var(--kit-ink)", fontFamily: JK, fontWeight: 800, fontSize: 48, padding: "20px 34px", display: "flex", alignItems: "center", maxWidth: 720 }}>{t.titulo}</div>
    </div>)},
  { id: "lt-redes", label: "Siga nas redes", w: 1000, h: 200, render: (p, t) => (
    <div style={{ position: "absolute", left: 20, bottom: 30, display: "flex", alignItems: "center", gap: 18 }}>
      <div style={{ background: "var(--kit-paper)", color: "var(--kit-ink)", fontFamily: JK, fontWeight: 800, fontSize: 36, padding: "16px 24px", borderRadius: 14 }}>SIGA</div>
      <div style={{ background: p.a, color: p.a === "var(--kit-yellow)" || p.a === "var(--kit-turquoise)" ? "var(--kit-ink)" : "var(--kit-paper)", fontFamily: JK, fontWeight: 800, fontSize: 52, padding: "12px 32px", borderRadius: 14, border: `6px solid ${p.b}` }}>{t.handle}</div>
    </div>)},
];

// ---------------- Frames 9:16 with transparent holes ----------------
type Hole = { x: number; y: number; w: number; h: number; r?: number } | { poly: string };
function holePath(h: Hole) {
  if ("poly" in h) return `M${h.poly}Z`;
  if (!h.r) return `M${h.x},${h.y}h${h.w}v${h.h}h-${h.w}Z`;
  const r = h.r ?? 0;
  return `M${h.x + r},${h.y}h${h.w - 2 * r}a${r},${r} 0 0 1 ${r},${r}v${h.h - 2 * r}a${r},${r} 0 0 1 -${r},${r}h-${h.w - 2 * r}a${r},${r} 0 0 1 -${r},-${r}v-${h.h - 2 * r}a${r},${r} 0 0 1 ${r},-${r}Z`;
}
function Frame({ holes, fill, children }: { holes: Hole[]; fill: string; children?: ReactNode }) {
  const d = `M0,0H1080V1920H0Z ` + holes.map(holePath).join(" ");
  return (<>
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}><path d={d} fill={fill} fillRule="evenodd" /></svg>
    {children}
  </>);
}
const abs = (s: CSSProperties): CSSProperties => ({ position: "absolute", ...s });
const Logo = ({ p, size = 56, style }: { p: Pal; size?: number; style?: CSSProperties }) => (
  <div style={abs({ fontFamily: SH, fontSize: size, color: p.ink === "var(--kit-paper)" ? "var(--kit-paper)" : p.ink, lineHeight: 1, whiteSpace: "nowrap", ...style })}>Entre o Hype e a Crítica</div>
);

const FRAMES: Item[] = [
  { id: "fr-split-h", label: "Tela dividida 50/50", w: 1080, h: 1920, render: (p) => (
    <Frame fill={p.a} holes={[{ x: 30, y: 30, w: 1020, h: 915, r: 36 }, { x: 30, y: 975, w: 1020, h: 915, r: 36 }]}>
      <div style={abs({ left: 340, top: 920, width: 400, height: 80, background: p.b, borderRadius: 999, display: "grid", placeItems: "center", fontFamily: SH, fontSize: 44, color: p.ink })}>Hype x Crítica</div>
    </Frame>)},
  { id: "fr-split-diag", label: "Corte diagonal", w: 1080, h: 1920, render: (p) => (
    <Frame fill={p.a} holes={[{ poly: "0,0 1080,0 1080,760 0,1060" }, { poly: "0,1120 1080,820 1080,1920 0,1920" }]}>
      <div style={abs({ left: 360, top: 900, transform: "rotate(-15.5deg)", background: p.b, padding: "6px 30px", fontFamily: AN, fontSize: 54, color: p.ink })}>VS</div>
    </Frame>)},
  { id: "fr-pip", label: "Reação (câmera no canto)", w: 1080, h: 1920, render: (p) => (
    <>
      <div style={abs({ left: 620, top: 1280, width: 420, height: 560, borderRadius: 40, border: `14px solid ${p.a}`, boxShadow: `0 0 0 8px ${p.b}` })} />
      <div style={abs({ left: 640, top: 1240, background: p.b, color: p.ink, fontFamily: JK, fontWeight: 800, fontSize: 32, padding: "6px 18px", borderRadius: 10 })}>REAGINDO</div>
    </>)},
  { id: "fr-pip-cima", label: "Conteúdo em cima, você embaixo", w: 1080, h: 1920, render: (p) => (
    <Frame fill={p.a} holes={[{ x: 40, y: 200, w: 1000, h: 640, r: 30 }, { x: 0, y: 960, w: 1080, h: 960 }]}>
      <div style={abs({ left: 40, top: 60, fontFamily: SH, fontSize: 70, color: "var(--kit-paper)" })}>Entre o Hype</div>
      <div style={abs({ left: 40, top: 860, height: 60, right: 40, background: p.b, borderRadius: 12, fontFamily: JK, fontWeight: 800, fontSize: 34, color: p.ink, display: "flex", alignItems: "center", paddingLeft: 24 })}>▼ minha opinião</div>
    </Frame>)},
  { id: "fr-triptico", label: "Tríptico (3 janelas)", w: 1080, h: 1920, render: (p) => (
    <Frame fill={p.a} holes={[{ x: 30, y: 180, w: 1020, h: 560, r: 28 }, { x: 30, y: 770, w: 1020, h: 560, r: 28 }, { x: 30, y: 1360, w: 1020, h: 530, r: 28 }]}>
      <Logo p={p} size={64} style={{ left: 40, top: 60 }} />
      {["1", "2", "3"].map((n, i) => <div key={n} style={abs({ left: 60, top: 210 + i * 590, width: 80, height: 80, borderRadius: 99, background: p.b, fontFamily: AN, fontSize: 50, color: p.ink, display: "grid", placeItems: "center" })}>{n}</div>)}
    </Frame>)},
  { id: "fr-cinema", label: "Letterbox de cinema", w: 1080, h: 1920, render: (p, t) => (
    <Frame fill="var(--kit-ink)" holes={[{ x: 0, y: 380, w: 1080, h: 1160 }]}>
      <div style={abs({ left: 0, right: 0, top: 140, textAlign: "center", fontFamily: BB, fontSize: 110, color: "var(--kit-paper)", letterSpacing: 6 })}>{t.titulo}</div>
      <div style={abs({ left: 0, right: 0, top: 380, height: 10, background: p.a })} />
      <div style={abs({ left: 0, right: 0, top: 1530, height: 10, background: p.a })} />
      <div style={abs({ left: 0, right: 0, top: 1640, textAlign: "center", fontFamily: SH, fontSize: 60, color: p.b })}>Entre o Hype e a Crítica</div>
    </Frame>)},
  { id: "fr-borda", label: "Borda da marca", w: 1080, h: 1920, render: (p) => (
    <Frame fill={p.a} holes={[{ x: 36, y: 36, w: 1008, h: 1848, r: 48 }]}>
      <div style={abs({ left: 60, bottom: 60, background: p.b, padding: "6px 24px 14px", borderRadius: 14, fontFamily: SH, fontSize: 44, color: p.ink })}>Entre o Hype</div>
    </Frame>)},
  { id: "fr-tv", label: "TV retrô", w: 1080, h: 1920, render: (p) => (
    <Frame fill={p.a} holes={[{ x: 90, y: 420, w: 900, h: 900, r: 110 }]}>
      <div style={abs({ left: 70, top: 400, width: 940, height: 940, borderRadius: 120, border: `20px solid ${p.b}` })} />
      <Logo p={p} size={70} style={{ left: 90, top: 200 }} />
      {[0, 1].map((i) => <div key={i} style={abs({ left: 380 + i * 220, top: 1440, width: 100, height: 100, borderRadius: 99, background: p.b })} />)}
    </Frame>)},
  { id: "fr-celular", label: "Tela de celular (print)", w: 1080, h: 1920, render: (p) => (
    <Frame fill={p.b} holes={[{ x: 200, y: 300, w: 680, h: 1320, r: 70 }]}>
      <div style={abs({ left: 180, top: 280, width: 720, height: 1360, borderRadius: 86, border: "20px solid var(--kit-ink)" })} />
      <div style={abs({ left: 470, top: 300, width: 140, height: 34, borderRadius: 99, background: "var(--kit-ink)" })} />
      <div style={abs({ left: 0, right: 0, top: 130, textAlign: "center", fontFamily: AN, fontSize: 80, color: p.ink })}>VIRALIZOU</div>
    </Frame>)},
  { id: "fr-chroma", label: "Cenário + janela de tela verde", w: 1080, h: 1920, render: (p) => (
    <Frame fill={p.a} holes={[{ x: 60, y: 260, w: 960, h: 1400, r: 500 }]}>
      <div style={abs({ left: 0, top: 0, width: 1080, height: 24, background: p.b })} />
      <Logo p={p} size={72} style={{ left: 80, top: 110 }} />
      <div style={abs({ left: 0, right: 0, bottom: 120, textAlign: "center", fontFamily: JK, fontWeight: 800, fontSize: 40, color: "var(--kit-paper)", letterSpacing: 6 })}>@ENTREOHYPE</div>
    </Frame>)},
];

// ---------------- Virtual backgrounds for green screen (opaque) ----------------
const FUNDOS: Item[] = [
  { id: "bg-gradiente", label: "Gradiente da marca", w: 1080, h: 1920, render: (p) => <div style={abs({ inset: 0, background: `linear-gradient(160deg, ${p.a}, ${p.b})` })} /> },
  { id: "bg-raios", label: "Raios pop", w: 1080, h: 1920, render: (p) => <div style={abs({ inset: 0, background: `repeating-conic-gradient(from 0deg at 50% 45%, ${p.a} 0 10deg, ${p.b} 10deg 20deg)` })} /> },
  { id: "bg-bolinhas", label: "Bolinhas de quadrinho", w: 1080, h: 1920, render: (p) => <div style={abs({ inset: 0, backgroundColor: p.a, backgroundImage: `radial-gradient(${p.b} 18%, transparent 20%)`, backgroundSize: "60px 60px" })} /> },
  { id: "bg-estudio", label: "Estúdio com logo", w: 1080, h: 1920, render: (p) => (<>
    <div style={abs({ inset: 0, background: `radial-gradient(circle at 50% 35%, var(--kit-preview), var(--kit-ink) 70%)` })} />
    <div style={abs({ left: 0, right: 0, top: 220, textAlign: "center", fontFamily: SH, fontSize: 120, color: p.a, textShadow: `0 0 40px ${p.a}` })}>Entre o Hype</div>
    <div style={abs({ left: 0, right: 0, top: 370, textAlign: "center", fontFamily: SH, fontSize: 90, color: p.b })}>e a Crítica</div>
  </>) },
  { id: "bg-neon", label: "Parede neon", w: 1080, h: 1920, render: (p) => (<>
    <div style={abs({ inset: 0, background: "var(--kit-night)", backgroundImage: "linear-gradient(var(--kit-grid) 2px, transparent 2px), linear-gradient(90deg, var(--kit-grid) 2px, transparent 2px)", backgroundSize: "80px 80px" })} />
    <div style={abs({ left: 120, top: 260, width: 840, height: 500, borderRadius: 40, border: `10px solid ${p.a}`, boxShadow: `0 0 60px ${p.a}, inset 0 0 40px ${p.a}` })} />
    <div style={abs({ left: 0, right: 0, top: 420, textAlign: "center", fontFamily: SH, fontSize: 100, color: p.b, textShadow: `0 0 30px ${p.b}` })}>Hype</div>
  </>) },
  { id: "bg-listras", label: "Listras diagonais", w: 1080, h: 1920, render: (p) => <div style={abs({ inset: 0, background: `repeating-linear-gradient(45deg, ${p.a} 0 80px, ${p.b} 80px 160px)` })} /> },
];

// ---------------- Stickers ----------------
const FRASES = ["VALE O HYPE", "NÃO VALE O HYPE", "DECEPÇÃO", "OBRA-PRIMA", "BOMBA!", "ALERTA DE SPOILER", "TEORIA", "CONFIRMADO", "RUMOR", "NOVA ERA", "PLOT TWIST", "SUPERESTIMADO", "SUBESTIMADO", "ASSISTA JÁ", "FLOPOU", "HYPOU", "CRÍTICA", "OPINIÃO IMPOPULAR"];
const STICKER_STYLES: { id: string; label: string; render: (p: Pal, f: string) => ReactNode }[] = [
  { id: "carimbo", label: "Carimbo", render: (p, f) => <div style={{ transform: "rotate(-8deg)", border: `10px solid ${p.a}`, color: p.a, fontFamily: AN, fontSize: 90, padding: "10px 36px", borderRadius: 18, background: "var(--kit-paper-glass)", whiteSpace: "nowrap" }}>{f}</div> },
  { id: "balao", label: "Balão pop", render: (p, f) => <div style={{ background: p.b, color: p.ink, fontFamily: "var(--kit-title-font)", fontSize: 84, padding: "16px 50px 34px", borderRadius: 60, border: "8px solid var(--kit-ink)", boxShadow: "12px 12px 0 var(--kit-ink)", whiteSpace: "nowrap" }}>{f.toLowerCase()}</div> },
  { id: "fita", label: "Fita adesiva", render: (p, f) => <div style={{ transform: "rotate(4deg)", background: p.a, color: p.a === "var(--kit-yellow)" || p.a === "var(--kit-turquoise)" ? "var(--kit-ink)" : "var(--kit-paper)", fontFamily: BB, fontSize: 110, padding: "6px 44px", letterSpacing: 4, clipPath: "polygon(2% 0,98% 4%,100% 50%,97% 100%,3% 96%,0 50%)", whiteSpace: "nowrap" }}>{f}</div> },
  { id: "neon", label: "Neon", render: (p, f) => <div style={{ color: "var(--kit-paper)", fontFamily: SY, fontWeight: 800, fontSize: 96, padding: "10px 40px", border: `6px solid ${p.b}`, borderRadius: 24, textShadow: `0 0 20px ${p.a}, 0 0 40px ${p.a}`, boxShadow: `0 0 30px ${p.b}`, whiteSpace: "nowrap" }}>{f}</div> },
];

const NOTAS = Array.from({ length: 10 }, (_, i) => String(i + 1));

function slug(s: string) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""); }

const STICKERS: Item[] = [
  ...STICKER_STYLES.flatMap((st) => FRASES.map((f) => ({ id: `st-${st.id}-${slug(f)}`, label: `${f} · ${st.label}`, w: 1000, h: 320, render: (p: Pal, t: Txt) => <div style={abs({ inset: 0, display: "grid", placeItems: "center" })}>{st.render(p, t.sticker.trim() || f)}</div> }))),
  ...NOTAS.map((n) => ({ id: `st-nota-${n}`, label: `Nota ${n}/10`, w: 500, h: 500, render: (p: Pal) => (
    <div style={abs({ inset: 30, borderRadius: 999, background: p.a, border: `16px solid ${p.b}`, display: "grid", placeItems: "center", color: "var(--kit-paper)", transform: "rotate(-6deg)" })}>
      <div style={{ textAlign: "center" }}><div style={{ fontFamily: AN, fontSize: 190, lineHeight: .9 }}>{n}</div><div style={{ fontFamily: JK, fontWeight: 800, fontSize: 40 }}>/ 10</div></div>
    </div>) })),
  { id: "st-termometro", label: "Termômetro do Hype", w: 1000, h: 300, render: (p) => (
    <div style={abs({ left: 30, right: 30, top: 70 })}>
      <div style={{ display: "flex", justifyContent: "space-between", fontFamily: SH, fontSize: 52, color: "var(--kit-paper)", textShadow: "0 3px 10px var(--kit-shadow-strong)" }}><span>Hype</span><span>Crítica</span></div>
      <div style={{ height: 60, borderRadius: 99, background: `linear-gradient(90deg, ${p.a}, ${p.b})`, border: "6px solid var(--kit-paper)", position: "relative" }}>
        <div style={{ position: "absolute", left: "62%", top: -24, width: 30, height: 96, background: "var(--kit-ink)", borderRadius: 8, border: "4px solid var(--kit-paper)" }} />
      </div>
    </div>) },
  { id: "st-estrelas", label: "Estrelas de review", w: 1000, h: 260, render: (p) => (
    <div style={abs({ inset: 0, display: "grid", placeItems: "center" })}><div style={{ fontSize: 150, color: p.b, letterSpacing: 10, WebkitTextStroke: `5px ${p.a}` }}>★★★★☆</div></div>) },
  { id: "st-logo", label: "Logo da marca", w: 1000, h: 300, render: (p) => (
    <div style={abs({ inset: 0, display: "grid", placeItems: "center" })}><div style={{ fontFamily: SH, fontSize: 100, color: p.a, WebkitTextStroke: "3px var(--kit-paper)", textShadow: `6px 6px 0 ${p.b}` }}>Entre o Hype e a Crítica</div></div>) },
];

type Cat = "lower" | "frames" | "stickers" | "fundos";
const CATS: { id: Cat; label: string; items: Item[] }[] = [
  { id: "lower", label: "Nomes e funções", items: LOWER },
  { id: "frames", label: "Molduras", items: FRAMES },
  { id: "stickers", label: "Stickers", items: STICKERS },
  { id: "fundos", label: "Fundos", items: FUNDOS },
];
const FONTS = [
  ["Shrikhand", "Marca"], ["Anton", "Manchete"], ["Syne", "Editorial"],
  ["Poppins", "Poppins"], ["Montserrat", "Montserrat"], ["Bebas Neue", "Letreiro"],
] as const;

// Fit the complete element, including rotated labels, within its transparent canvas.
function Art({ item, p, t, font }: { item: Item; p: Pal; t: Txt; font: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, x: 0, y: 0 });
  useLayoutEffect(() => {
    let cancelled = false;
    const measure = () => {
      const node = ref.current;
      if (!node || cancelled || item.id.startsWith("fr-") || item.id.startsWith("bg-")) return;
      node.style.transform = "none";
      const origin = node.getBoundingClientRect();
      const bounds = Array.from(node.querySelectorAll<HTMLElement>("div, span")).map(el => el.getBoundingClientRect()).filter(r => r.width && r.height);
      if (!bounds.length) return;
      // Account for the parent's thumbnail scale, which is not part of the exported artwork.
      const parentScale = origin.width / item.w || 1;
      const left = (Math.min(...bounds.map(r => r.left)) - origin.left) / parentScale;
      const right = (Math.max(...bounds.map(r => r.right)) - origin.left) / parentScale;
      const top = (Math.min(...bounds.map(r => r.top)) - origin.top) / parentScale;
      const bottom = (Math.max(...bounds.map(r => r.bottom)) - origin.top) / parentScale;
      const scale = Math.min(1, (item.w - 60) / (right - left), (item.h - 60) / (bottom - top));
      const x = (item.w - (right - left) * scale) / 2 - left * scale;
      const y = (item.h - (bottom - top) * scale) / 2 - top * scale;
      node.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
      setFit({ scale, x, y });
    };
    measure();
    void document.fonts.ready.then(measure);
    return () => { cancelled = true; };
  }, [item, p, t, font]);
  return <div className="kit-art" style={{ position: "relative", width: item.w, height: item.h, overflow: "hidden", "--kit-title-font": `'${font}', sans-serif` } as CSSProperties}>
    <div ref={ref} style={{ position: "absolute", inset: 0, transformOrigin: "top left", transform: `translate(${fit.x}px, ${fit.y}px) scale(${fit.scale})` }}>{item.render(p, t)}</div>
  </div>;
}

function bgStyle(bg: string): CSSProperties {
  if (bg === "xadrez") return { backgroundColor: "var(--kit-paper)", backgroundImage: "conic-gradient(var(--kit-checker) 25%, var(--kit-paper) 0 50%, var(--kit-checker) 0 75%, var(--kit-paper) 0)", backgroundSize: "20px 20px" };
  return { background: bg === "verde" ? "var(--kit-chroma)" : "var(--kit-preview)" };
}
function Preview({ item, p, t, bg, font, small = false }: { item: Item; p: Pal; t: Txt; bg: string; font: string; small?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => { if (entry) setWidth(entry.contentRect.width); });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const scale = Math.min(width / item.w, (small ? 170 : 520) / item.h);
  return <div ref={ref} className="w-full min-w-0">
    <div data-testid={small ? undefined : "kit-preview"} className="mx-auto overflow-hidden rounded-md" style={{ width: item.w * scale, height: item.h * scale, ...bgStyle(bg) }}>
      <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}><Art item={item} p={p} t={t} font={font} /></div>
    </div>
  </div>;
}

export function CapCutKit() {
  const [cat, setCat] = useState<Cat>("lower");
  const [pal, setPal] = useState<PalKey>("oficial");
  const [font, setFont] = useState("Shrikhand");
  const [bg, setBg] = useState("xadrez");
  const [t, setT] = useState<Txt>({ nome: "Rafael Domingues", funcao: "Crítico de cultura pop", handle: "@entreohype", titulo: "Vale o hype?", sticker: "" });
  const [sel, setSel] = useState("lt-oficial");
  const [busy, setBusy] = useState<"one" | "all" | null>(null);
  const [progress, setProgress] = useState(0);
  const exportRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState<Item | null>(null);
  const group = CATS.find(c => c.id === cat) ?? CATS[0];
  if (!group) return null;
  const item = group.items.find(i => i.id === sel) ?? group.items[0];
  const p = PALETAS[pal];

  const save = (url: string, name: string) => {
    const a = document.createElement("a"); a.href = url; a.download = name; a.click();
  };
  async function download(items: Item[], mode: "one" | "all") {
    setBusy(mode); setProgress(0);
    const zip = new JSZip();
    try {
      await document.fonts.ready;
      for (const [index, entry] of items.entries()) {
        setExporting(entry);
        await new Promise<void>(r => requestAnimationFrame(() => requestAnimationFrame(() => r())));
        const node = exportRef.current;
        if (!node) throw new Error("Missing export canvas");
        const url = await toPng(node, { pixelRatio: 1, cacheBust: true, width: entry.w, height: entry.h });
        const name = `hype-${entry.id}-${pal}.png`;
        if (mode === "one") save(url, name);
        else {
          const data = url.split(",")[1];
          if (!data) throw new Error("Invalid PNG");
          zip.file(name, data, { base64: true });
        }
        setProgress(index + 1);
      }
      if (mode === "all") {
        const blob = await zip.generateAsync({ type: "blob" });
        const url = URL.createObjectURL(blob);
        save(url, `hype-kit-${cat}-${pal}.zip`);
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
      toast.success(mode === "all" ? "Coleção baixada em ZIP" : "PNG baixado");
    } catch { toast.error("Não foi possível gerar o arquivo. Tente novamente."); }
    finally { setBusy(null); setExporting(null); }
  }
  const field = (k: keyof Txt, label: string) => <div className="min-w-0 space-y-1"><Label htmlFor={`kit-${k}`}>{label}</Label><Input id={`kit-${k}`} value={t[k]} onChange={e => setT({ ...t, [k]: e.target.value })} /></div>;

  if (!item) return null;
  return <div className="space-y-6">
    <div className="flex flex-wrap gap-2" role="tablist" aria-label="Categorias do kit">
      {CATS.map(c => <Button key={c.id} role="tab" aria-selected={cat === c.id} variant={cat === c.id ? "default" : "outline"} disabled={!!busy} onClick={() => { setCat(c.id); setSel(c.items[0]?.id ?? ""); }}>{c.label}<span className="opacity-70">{c.items.length}</span></Button>)}
    </div>
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
      <section className="min-w-0">
        <div className="grid max-h-[1000px] grid-cols-2 gap-3 overflow-y-auto p-1 sm:grid-cols-3">
          {group.items.map(i => <Button key={i.id} variant="outline" disabled={!!busy} aria-label={i.label} aria-pressed={i.id === item.id} onClick={() => setSel(i.id)} className={cn("h-auto min-w-0 flex-col items-stretch whitespace-normal p-3", i.id === item.id && "border-primary ring-1 ring-primary")}>
            <div className="flex h-[175px] items-center"><Preview item={i} p={p} t={t} bg={bg} font={font} small /></div>
            <span className="min-h-8 text-left text-xs leading-4">{i.label}</span>
          </Button>)}
        </div>
      </section>
      <section className="min-w-0 space-y-5 border-t pt-6 xl:border-t-0 xl:border-l xl:pl-6 xl:pt-0">
        <fieldset disabled={!!busy} className="space-y-5">
          <div><Label>Cores</Label><div className="mt-2 flex flex-wrap gap-2">
            {(Object.keys(PALETAS) as PalKey[]).map(k => <Button key={k} variant="outline" size="icon" onClick={() => setPal(k)} aria-label={PALETAS[k].label} aria-pressed={pal === k} title={PALETAS[k].label} className={cn("overflow-hidden p-0", pal === k && "ring-2 ring-foreground")}><span className="flex h-full w-full"><span className="h-full w-1/2" style={{ background: PALETAS[k].a }} /><span className="h-full w-1/2" style={{ background: PALETAS[k].b }} /></span></Button>)}
          </div></div>
          {cat === "lower" && <><div className="grid gap-3 sm:grid-cols-2">{field("nome", "Nome")}{field("funcao", "Função / segundo nome")}{field("handle", "@ nas redes")}{field("titulo", "Título do quadro")}</div>
            <div className="space-y-1"><Label>Fonte do nome</Label><Select value={font} onValueChange={setFont}><SelectTrigger aria-label="Fonte do nome"><SelectValue /></SelectTrigger><SelectContent>{FONTS.map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select></div></>}
          {cat === "frames" && field("titulo", "Título do quadro")}
          {cat === "stickers" && item.id.startsWith("st-") && field("sticker", "Texto personalizado do selo")}
          <div><Label>Fundo da prévia</Label><div className="mt-2 flex flex-wrap gap-2">{([ ["xadrez", "Transparência"], ["verde", "Tela verde"], ["escuro", "Escuro"] ] as const).map(([key,label]) => <Button key={key} size="sm" variant={bg === key ? "secondary" : "outline"} onClick={() => setBg(key)}>{label}</Button>)}</div></div>
        </fieldset>
        <Preview item={item} p={p} t={t} bg={bg} font={font} />
        <div className="flex flex-wrap items-baseline justify-between gap-2"><p className="text-sm font-semibold">{item.label}</p><span className="text-xs text-muted-foreground">{item.w} × {item.h} · {cat === "fundos" ? "Fundo opaco" : "PNG transparente"}</span></div>
        <div className="flex flex-wrap gap-2">
          <Button disabled={!!busy} onClick={() => void download([item], "one")}><Download />Baixar PNG</Button>
          <Button variant="outline" disabled={!!busy} onClick={() => void download(group.items, "all")}><Download />Coleção ZIP · {group.items.length}</Button>
        </div>
        {busy && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />{progress} / {busy === "all" ? group.items.length : 1} arquivos</p>}
      </section>
    </div>
    <div className="pointer-events-none fixed -left-[10000px] top-0" aria-hidden>{exporting && <div ref={exportRef} style={{ width: exporting.w, height: exporting.h }}><Art item={exporting} p={p} t={t} font={font} /></div>}</div>
  </div>;
}
