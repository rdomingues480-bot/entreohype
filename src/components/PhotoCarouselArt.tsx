import { useRef, type ReactNode, type PointerEvent, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { PHOTO_MODELS, constrainTextPosition, type PhotoModel, type TextPosition } from "@/lib/studio-layout";

export type PhotoTextSettings = {
  titlePosition?: TextPosition;
  textPosition?: TextPosition;
  textWidth?: number;
  textTone?: "auto" | "light" | "dark";
  textBacking?: "none" | "paper" | "color";
};
type Props = {
  model: PhotoModel; photo: ReactNode; title: string; text: string; height: number;
  main: string; accent: string; tag: string; footer: ReactNode;
  font: { title: string; body: string; weight: number };
  titleScale: number; textScale: number; align: "left" | "center" | "right"; upper: boolean;
  settings: PhotoTextSettings; onChange?: (patch: PhotoTextSettings) => void;
};

export function PhotoCarouselArt(props: Props) {
  const { model, photo, main, accent, tag, footer, settings, onChange } = props;
  const canvas = useRef<HTMLDivElement>(null);
  const drag = useRef<{ key: "titlePosition" | "textPosition"; x: number; y: number; start: TextPosition; maxWidth: number; maxHeight: number } | null>(null);
  const defaults = PHOTO_MODELS.find((item) => item.id === model);
  if (!defaults) return null;
  const darkPhoto = ["foto-full", "foto-cinema", "foto-cantos"].includes(model);
  const tone = settings.textTone === "light" ? "text-primary-foreground" : settings.textTone === "dark" ? "text-tinta" : darkPhoto ? "text-primary-foreground" : "text-tinta";
  const width = settings.textWidth ?? (model === "foto-lateral" ? 32 : 82);
  const backing = settings.textBacking ?? (model === "foto-marcador" ? "color" : "none");

  function startDrag(event: PointerEvent<HTMLDivElement>, key: "titlePosition" | "textPosition", start: TextPosition) {
    if (!onChange || event.button !== 0 || !canvas.current) return;
    event.preventDefault();
    const bounds = canvas.current.getBoundingClientRect();
    const box = event.currentTarget.getBoundingClientRect();
    drag.current = { key, x: event.clientX, y: event.clientY, start, maxWidth: box.width / bounds.width * 100, maxHeight: box.height / bounds.height * 100 };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const active = drag.current;
    if (!active || !canvas.current || !onChange) return;
    const bounds = canvas.current.getBoundingClientRect();
    onChange({ [active.key]: constrainTextPosition({ x: active.start.x + (event.clientX - active.x) / bounds.width * 100, y: active.start.y + (event.clientY - active.y) / bounds.height * 100 }, active.maxWidth, active.maxHeight) });
  }
  function nudge(event: KeyboardEvent<HTMLDivElement>, key: "titlePosition" | "textPosition", position: TextPosition) {
    if (!onChange || !canvas.current) return;
    const directions: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    const box = event.currentTarget.getBoundingClientRect();
    const bounds = canvas.current.getBoundingClientRect();
    const step = event.shiftKey ? 5 : 1;
    onChange({ [key]: constrainTextPosition({ x: position.x + direction[0] * step, y: position.y + direction[1] * step }, width, box.height / bounds.height * 100) });
  }
  function textBox(key: "titlePosition" | "textPosition", content: string, heading: boolean) {
    if (!content && !heading) return null;
    const position = settings[key] ?? (heading ? defaults?.title : defaults?.text) ?? { x: 6, y: 70 };
    const fontSize = (heading ? (model === "foto-lateral" ? 56 : 72) * props.titleScale : 32 * props.textScale);
    return (
      <div
        data-text-layer={heading ? "title" : "body"}
        role={onChange ? "group" : undefined}
        aria-label={onChange ? (heading ? "Mover título" : "Mover texto de apoio") : undefined}
        tabIndex={onChange ? 0 : undefined}
        onPointerDown={onChange ? (e) => startDrag(e, key, position) : undefined}
        onPointerMove={onChange ? move : undefined}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
        onKeyDown={onChange ? (e) => nudge(e, key, position) : undefined}
        className={cn("absolute z-10 break-words", onChange && "touch-none cursor-move select-none outline-offset-8 hover:outline-2 hover:outline-primary focus-visible:outline-2 focus-visible:outline-primary", backing === "paper" && "bg-background p-5 text-tinta", backing === "color" && cn(main, "p-5 text-tinta"), backing === "none" && tone)}
        style={{ left: `${position.x}%`, top: `${position.y}%`, width: `${width}%`, maxHeight: `${100 - position.y}%`, overflow: "hidden", textAlign: props.align }}
      >
        {heading ? <h2 style={{ fontFamily: props.font.title, fontSize, fontWeight: props.font.weight, letterSpacing: 0, lineHeight: 1.08, textTransform: props.upper ? "uppercase" : "none" }}>{content || "Sua manchete aqui"}</h2>
          : <p className="whitespace-pre-wrap font-medium leading-snug" style={{ fontFamily: props.font.body, fontSize }}>{content}</p>}
      </div>
    );
  }
  return (
    <div ref={canvas} className="absolute inset-0 bg-background">
      {model === "foto-full" && <><div className="absolute inset-0">{photo}</div><div className="absolute inset-0 bg-gradient-to-t from-tinta/90 via-transparent to-transparent" /><div className={cn("absolute left-[6%] top-[6%] h-2 w-24", main)} /></>}
      {model === "foto-margem" && <><div className="absolute inset-x-[6%] bottom-[31%] top-[6%]">{photo}</div><div className={cn("absolute left-[6%] top-[71%] h-2 w-20", main)} /></>}
      {model === "foto-cinema" && <><div className="absolute inset-0 bg-tinta" /><div className="absolute inset-x-0 bottom-[32%] top-[14%]">{photo}</div><div className={cn("absolute left-[7%] top-[69%] h-1 w-24", accent)} /></>}
      {model === "foto-legenda" && <><div className="absolute inset-x-0 bottom-[29%] top-0">{photo}</div><div className={cn("absolute inset-x-0 top-[71%] h-2", main)} /></>}
      {model === "foto-offset" && <><div className={cn("absolute left-[4%] right-[5%] top-[5%] h-[61%]", accent)} /><div className="absolute bottom-[31%] left-[10%] right-0 top-[8%]">{photo}</div><div className={cn("absolute left-0 top-[72%] h-24 w-3", main)} /></>}
      {model === "foto-lateral" && <><div className="absolute inset-y-0 left-[39%] right-0">{photo}</div><div className={cn("absolute bottom-[5%] left-[36%] top-[5%] w-2", main)} /></>}
      {model === "foto-cantos" && <><div className="absolute inset-0">{photo}</div><div className="absolute inset-0 bg-gradient-to-t from-tinta/90 via-transparent to-transparent" /><div className={cn("absolute left-[5%] top-[5%] h-2 w-20", main)} /><div className={cn("absolute left-[5%] top-[5%] h-20 w-2", main)} /><div className={cn("absolute bottom-[5%] right-[5%] h-2 w-20", accent)} /><div className={cn("absolute bottom-[5%] right-[5%] h-20 w-2", accent)} /></>}
      {model === "foto-marcador" && <div className="absolute inset-0">{photo}</div>}
      {tag && <span className={cn("absolute left-[6%] top-[4%] max-w-[85%] break-words text-[24px] font-bold uppercase", darkPhoto ? "text-primary-foreground" : "bg-background px-3 py-1 text-tinta")}>{tag}<span className={cn("mt-1 block h-1 w-12", accent)} /></span>}
      {textBox("titlePosition", props.title, true)}
      {textBox("textPosition", props.text, false)}
      <div className={cn("pointer-events-none", darkPhoto ? "text-primary-foreground" : "text-tinta")}>{footer}</div>
    </div>
  );
}