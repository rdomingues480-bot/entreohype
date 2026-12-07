import { useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import JSZip from 'jszip';
import { Check, Download, Loader2, Pause, Play, Plus, Sparkles, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { reviewVideoSubtitles } from '@/lib/subtitles.functions';
import { COLORS, exportSrt, readSubtitles, splitCues, timestamp, words, type Highlight, type SubtitleBlock } from '@/lib/subtitles';
import { canvasBlob, DEFAULT_SUBTITLE_STYLE, drawSubtitle, renderSubtitledVideo, saveBlob, type SubtitleStyle } from '@/lib/subtitle-renderer';

const fonts = ['Montserrat', 'Poppins', 'Anton', 'Oswald'] as const;
const animations = { pop: 'Pop', zoom: 'Zoom', fade: 'Fade', none: 'Sem animação' } as const;
export function SubtitleStudio() {
  const review = useServerFn(reviewVideoSubtitles);
  const [source, setSource] = useState(''); const [context, setContext] = useState('');
  const [duration, setDuration] = useState(30); const [count, setCount] = useState(3);
  const [blocks, setBlocks] = useState<SubtitleBlock[]>([]); const [changes, setChanges] = useState<string[]>([]);
  const [estimated, setEstimated] = useState(false); const [busy, setBusy] = useState(false); const [exporting, setExporting] = useState(false);
  const [style, setStyle] = useState<SubtitleStyle>(DEFAULT_SUBTITLE_STYLE);
  const [time, setTime] = useState(0); const [playing, setPlaying] = useState(false); const [videoUrl, setVideoUrl] = useState(''); const [progress, setProgress] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null); const video = useRef<HTMLVideoElement>(null); const srtFile = useRef<HTMLInputElement>(null); const videoFile = useRef<HTMLInputElement>(null);
  const last = blocks.at(-1)?.end ?? 0; const pending = blocks.flatMap(b => b.highlights).filter(h => !h.approved).length;
  useEffect(() => () => { if (videoUrl) URL.revokeObjectURL(videoUrl); }, [videoUrl]);
  useEffect(() => {
    let frame = 0; let previous = performance.now(); let clock = time;
    const draw = (now: number) => {
      if (playing) { clock = videoUrl && video.current ? video.current.currentTime * 1000 : clock + now - previous; if (clock >= last && !videoUrl) { clock = 0; setPlaying(false); } setTime(clock); }
      previous = now;
      const ctx = canvas.current?.getContext('2d');
      if (ctx && canvas.current) {
        ctx.clearRect(0, 0, canvas.current.width, canvas.current.height);
        if (videoUrl && video.current && video.current.readyState >= 2) ctx.drawImage(video.current, 0, 0, canvas.current.width, canvas.current.height);
        const block = blocks.find(b => clock >= b.start && clock < b.end);
        if (block) drawSubtitle(ctx, block, clock, style);
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw); return () => cancelAnimationFrame(frame);
  }, [blocks, style, playing, videoUrl, last, playing ? null : time]);
  async function prepare(withLove: boolean) {
    try {
      const parsed = readSubtitles(source, duration);
      if (parsed.cues.reduce((n, c) => n + c.text.length, 0) > 10000 || parsed.cues.length > 250) throw new Error('Use até 10 mil caracteres e 250 legendas por revisão.');
      setBusy(true); setPlaying(false); video.current?.pause();
      const result = withLove ? await review({ data: { cues: parsed.cues, count, context } }) : { blocks: splitCues(parsed.cues, count), changes: [] };
      setBlocks(result.blocks); setChanges(result.changes); setEstimated(parsed.estimated); setTime(0);
      toast.success(withLove ? 'Revisão pronta. Aprove os destaques que gostar.' : 'Blocos preparados.');
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Não consegui preparar as legendas.'); } finally { setBusy(false); }
  }
  const updateBlock = (id: string, patch: Partial<SubtitleBlock>) => setBlocks(bs => bs.map(b => b.id === id ? { ...b, ...patch } : b));
  function updateHighlight(id: string, index: number, patch: Partial<Highlight>) { setBlocks(bs => bs.map(b => b.id === id ? { ...b, highlights: b.highlights.map((h, i) => i === index ? { ...h, ...patch } : h) } : b)); }
  async function pngs() {
    setExporting(true);
    try {
      await document.fonts.ready; const zip = new JSZip(); const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const ctx = c.getContext('2d'); if (!ctx) throw new Error('PNG indisponível.');
      const timing: string[] = ['arquivo,inicio_ms,fim_ms'];
      for (const [i, b] of blocks.entries()) {
        for (let w = 0; w < words(b.text).length; w++) {
          const start = Math.round(b.start + (b.end - b.start) * w / words(b.text).length); const end = Math.round(b.start + (b.end - b.start) * (w + 1) / words(b.text).length);
          ctx.clearRect(0, 0, 1080, 1920); drawSubtitle(ctx, b, (start + end) / 2, style);
          const name = `legenda-${String(i + 1).padStart(3, '0')}-palavra-${w + 1}.png`; zip.file(name, await canvasBlob(c)); timing.push(`${name},${start},${end}`);
        }
      }
      zip.file('legendas.srt', exportSrt(blocks)); zip.file('tempos.csv', timing.join('\n'));
      zip.file('LEIA-ME.txt', 'PNGs transparentes 1080x1920 com os destaques aprovados. Importe como sobreposições no CapCut e use tempos.csv para posicionar cada imagem. PNGs são estáticos; a animação fica no vídeo exportado pelo Estúdio. SRT contém somente texto e tempos. Tempos por palavra são estimados: confira com o áudio.');
      saveBlob(await zip.generateAsync({ type: 'blob' }), 'legendas-capcut.zip'); toast.success('Kit de legendas baixado.');
    } catch { toast.error('Não consegui gerar os PNGs.'); } finally { setExporting(false); }
  }
  async function exportVideo() {
    setExporting(true); setPlaying(false); video.current?.pause(); setProgress(0);
    try { await document.fonts.ready; saveBlob(await renderSubtitledVideo(videoUrl, blocks, style, setProgress), 'entre-o-hype-legendado.webm'); toast.success('Vídeo legendado baixado com os destaques aprovados.'); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'A exportação falhou.'); } finally { setExporting(false); }
  }
  async function togglePlay() {
    if (playing) { video.current?.pause(); setPlaying(false); } else { if (video.current && videoUrl) { video.current.currentTime = time / 1000; try { await video.current.play(); } catch { toast.error('Não consegui reproduzir esse vídeo.'); return; } } setPlaying(true); }
  }
  const lock = busy || exporting;
  return <div className="space-y-6">
    <div><h1 className="text-4xl text-primary">Legendas dinâmicas</h1><p className="mt-1 text-sm text-muted-foreground">Love · revisão de fala e destaques para vídeo</p></div>
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <section className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><Label htmlFor="subtitle-source">Legendas do vídeo</Label><Button variant="outline" disabled={lock} onClick={() => srtFile.current?.click()}><Upload /> Importar SRT</Button></div>
        <input type="file" accept=".srt,.vtt" ref={srtFile} className="hidden" onChange={async e => { const f = e.target.files?.[0]; if (!f) return; if (f.size > 200000) { toast.error('Use um arquivo de até 200 KB.'); return; } setSource(await f.text()); e.target.value = ''; }} />
        <Textarea id="subtitle-source" rows={7} value={source} disabled={lock} onChange={e => setSource(e.target.value)} placeholder="Cole o texto falado ou importe as legendas do CapCut" />
        <Label htmlFor="subtitle-context">Nomes e contexto para a Love</Label><Input id="subtitle-context" value={context} disabled={lock} maxLength={1500} onChange={e => setContext(e.target.value)} placeholder="Ex.: Visionquest, Marvel, Pedro Pascal" />
        <div className="flex flex-wrap items-end gap-4">
          <div><Label htmlFor="subtitle-count">Palavras por bloco</Label><select className="subtitle-select mt-1" id="subtitle-count" value={count} disabled={lock} onChange={e => setCount(Number(e.target.value))}>{[1, 2, 3, 4].map(n => <option key={n} value={n}>{n} {n === 1 ? 'palavra' : 'palavras'}</option>)}</select></div>
          {!source.includes('-->') && <div><Label htmlFor="subtitle-duration">Duração do texto (segundos)</Label><Input id="subtitle-duration" type="number" min={1} max={600} value={duration} disabled={lock} onChange={e => setDuration(Math.max(1, Math.min(600, Number(e.target.value) || 1)))} className="mt-1 w-28" /></div>}
        </div>
        <div className="flex flex-wrap gap-2"><Button disabled={lock || !source.trim()} onClick={() => void prepare(true)}>{busy ? <Loader2 className="animate-spin" /> : <Sparkles />} Revisar e sugerir destaques</Button><Button variant="outline" disabled={lock || !source.trim()} onClick={() => void prepare(false)}>Preparar sem IA</Button></div>
        <p className="text-xs text-muted-foreground">A revisão da Love usa créditos de IA. Edição e exportação local não usam créditos.</p>
        {blocks.length > 0 && <>
          <p role="status" className="border-l-4 border-primary bg-accent p-3 text-sm">{estimated ? 'Texto sem tempos: sincronização estimada pela duração informada.' : 'Limites originais do SRT preservados; tempos dentro de cada bloco são estimados.'} Confira a fala na prévia antes de exportar.</p>
          {changes.length > 0 && <details className="border-b pb-3"><summary className="cursor-pointer text-sm font-semibold">Correções e observações da Love ({changes.length})</summary><ul className="mt-2 list-disc pl-5 text-sm">{changes.map((c, i) => <li key={i}>{c}</li>)}</ul></details>}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4"><h2 className="text-2xl">Destaques para aprovar</h2><Button variant="outline" disabled={lock || !pending} onClick={() => setBlocks(bs => bs.map(b => ({ ...b, highlights: b.highlights.map(h => ({ ...h, approved: true })) })))}><Check /> Aprovar todos ({pending})</Button></div>
          <div className="max-h-[700px] space-y-3 overflow-y-auto pr-1">{blocks.map((b, i) => <article key={b.id} className="space-y-3 rounded-lg border p-3">
            <div className="flex items-center justify-between"><Button size="sm" variant="ghost" disabled={lock} onClick={() => { setTime(b.start); setPlaying(false); if (video.current) { video.current.pause(); video.current.currentTime = b.start / 1000; } }}>#{i + 1} · {timestamp(b.start)} — {timestamp(b.end)}</Button><span className="text-xs text-muted-foreground">{words(b.text).length} palavras</span></div>
            <Input aria-label={`Texto do bloco ${i + 1}`} value={b.text} disabled={lock} onChange={e => updateBlock(b.id, { text: e.target.value, highlights: [] })} onBlur={() => { if (words(b.text).length > count) toast.message('Este bloco ficou maior que o ritmo escolhido. Ajuste o texto ou prepare novamente.'); }} />
            <div className="grid grid-cols-2 gap-2"><div><Label htmlFor={`start-${b.id}`}>Início (s)</Label><Input id={`start-${b.id}`} type="number" step="0.01" min={0} value={b.start / 1000} disabled={lock} onChange={e => updateBlock(b.id, { start: Math.round(Number(e.target.value) * 1000) })} /></div><div><Label htmlFor={`end-${b.id}`}>Fim (s)</Label><Input id={`end-${b.id}`} type="number" step="0.01" min={0} value={b.end / 1000} disabled={lock} onChange={e => updateBlock(b.id, { end: Math.round(Number(e.target.value) * 1000) })} /></div></div>
            {b.highlights.map((h, index) => <div key={index} className="space-y-3 border-t pt-3">
              <div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold break-words">{words(b.text)[h.word]} · {h.approved ? 'Aprovado' : 'Sugestão'}</p><Switch aria-label={`Aprovar destaque do bloco ${i + 1}`} checked={h.approved} disabled={lock} onCheckedChange={approved => updateHighlight(b.id, index, { approved })} /></div>
              <p className="text-xs text-muted-foreground">{h.reason}</p>
              <div className="grid grid-cols-2 gap-2">
                <div><Label htmlFor={`word-${b.id}`}>Palavra</Label><select id={`word-${b.id}`} className="subtitle-select" value={h.word} disabled={lock} onChange={e => updateHighlight(b.id, index, { word: Number(e.target.value) })}>{words(b.text).map((w, n) => <option key={n} value={n}>{w}</option>)}</select></div>
                <div><Label htmlFor={`font-${b.id}`}>Fonte do destaque</Label><select id={`font-${b.id}`} className="subtitle-select" value={h.font} disabled={lock} onChange={e => updateHighlight(b.id, index, { font: e.target.value as Highlight['font'] })}>{fonts.map(f => <option key={f}>{f}</option>)}</select></div>
                <div><Label htmlFor={`color-${b.id}`}>Cor</Label><select id={`color-${b.id}`} className="subtitle-select" value={h.color} disabled={lock} onChange={e => updateHighlight(b.id, index, { color: e.target.value as Highlight['color'] })}>{Object.entries(COLORS).map(([key, c]) => <option key={key} value={key}>{c.label}</option>)}</select></div>
                <div><Label htmlFor={`animation-${b.id}`}>Animação</Label><select id={`animation-${b.id}`} className="subtitle-select" value={h.animation} disabled={lock} onChange={e => updateHighlight(b.id, index, { animation: e.target.value as Highlight['animation'] })}>{Object.entries(animations).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div>
              </div><div className="flex items-center gap-2"><Switch id={`upper-${b.id}`} disabled={lock} checked={h.upper} onCheckedChange={upper => updateHighlight(b.id, index, { upper })} /><Label htmlFor={`upper-${b.id}`}>CAIXA ALTA</Label></div>
            </div>)}
            {!b.highlights.length && <Button size="sm" variant="outline" disabled={lock || !b.text.trim()} onClick={() => updateBlock(b.id, { highlights: [{ word: 0, approved: false, upper: true, color: 'yellow', font: style.font, animation: 'pop', reason: 'Destaque escolhido por você.' }] })}><Plus /> Escolher destaque</Button>}
          </article>)}</div>
        </>}
      </section>
      <section className="min-w-0 space-y-4 xl:sticky xl:top-24 xl:self-start">
        <h2 className="text-2xl">Prévia do vídeo</h2>
        <div className="subtitle-stage mx-auto w-full max-w-[360px] overflow-hidden rounded-lg"><canvas ref={canvas} width={720} height={1280} className="block h-full w-full" aria-label="Prévia das legendas aprovadas" /></div>
        <video ref={video} src={videoUrl || undefined} className="hidden" playsInline preload="auto" onEnded={() => setPlaying(false)} onLoadedMetadata={() => { if (video.current) { setDuration(Math.round(video.current.duration)); if (canvas.current) { const ratio = video.current.videoHeight / video.current.videoWidth; canvas.current.height = Math.round(720 * ratio); } } }} />
        <div className="flex items-center gap-2"><Button size="icon" variant="outline" aria-label={playing ? 'Pausar prévia' : 'Reproduzir prévia'} disabled={lock || !blocks.length} onClick={() => void togglePlay()}>{playing ? <Pause /> : <Play />}</Button><input type="range" aria-label="Tempo da prévia" min={0} max={Math.max(last, duration * 1000)} step={20} value={time} disabled={lock} className="min-w-0 flex-1" onChange={e => { setTime(Number(e.target.value)); if (video.current) video.current.currentTime = Number(e.target.value) / 1000; }} /><span className="text-xs tabular-nums">{timestamp(time)}</span></div>
        <Button variant="outline" className="w-full" disabled={lock} onClick={() => videoFile.current?.click()}><Upload /> {videoUrl ? 'Trocar vídeo' : 'Adicionar meu vídeo'}</Button>
        <input ref={videoFile} type="file" accept="video/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (!f) return; if (f.size > 500000000) { toast.error('Use um vídeo de até 500 MB.'); return; } setPlaying(false); setTime(0); setVideoUrl(URL.createObjectURL(f)); e.target.value = ''; }} />
        <div className="grid grid-cols-2 gap-3"><div><Label htmlFor="subtitle-font">Fonte base</Label><select id="subtitle-font" className="subtitle-select" disabled={lock} value={style.font} onChange={e => setStyle(s => ({ ...s, font: e.target.value as SubtitleStyle['font'] }))}>{fonts.map(f => <option key={f}>{f}</option>)}</select></div><div><Label htmlFor="subtitle-mode">Exibição</Label><select id="subtitle-mode" className="subtitle-select" disabled={lock} value={style.mode} onChange={e => setStyle(s => ({ ...s, mode: e.target.value as SubtitleStyle['mode'] }))}><option value="phrase">Bloco + palavra ativa</option><option value="word">Uma palavra por vez</option></select></div></div>
        <div><Label htmlFor="subtitle-size">Tamanho ({style.size}%)</Label><input id="subtitle-size" type="range" min={3} max={9} step={.5} disabled={lock} value={style.size} className="mt-2 w-full" onChange={e => setStyle(s => ({ ...s, size: Number(e.target.value) }))} /></div>
        <div><Label htmlFor="subtitle-position">Altura na tela ({style.y}%)</Label><input id="subtitle-position" type="range" min={15} max={85} disabled={lock} value={style.y} className="mt-2 w-full" onChange={e => setStyle(s => ({ ...s, y: Number(e.target.value) }))} /></div>
        <ExportActions blocks={blocks} lock={lock} videoUrl={videoUrl} onPng={() => void pngs()} onVideo={() => void exportVideo()} />
        {exporting && <p role="status" className="text-sm text-primary"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />{progress > 0 ? `Exportando vídeo: ${Math.round(progress * 100)}%` : 'Preparando arquivo…'}</p>}
        <p className="text-xs text-muted-foreground">Só destaques aprovados são exportados. Vídeo WebM inclui sua imagem, áudio e animações; leva aproximadamente a duração do vídeo, com esta aba aberta. PNGs são estáticos. SRT leva apenas texto e tempos.</p>
      </section>
    </div>
  </div>;
}
function ExportActions({ blocks, lock, videoUrl, onPng, onVideo }: { blocks: SubtitleBlock[]; lock: boolean; videoUrl: string; onPng: () => void; onVideo: () => void }) {
  const valid = blocks.length > 0 && blocks.every((b, i) => b.text.trim() && b.start >= 0 && b.end > b.start && (i === 0 || b.start >= (blocks[i - 1]?.end ?? 0)));
  return <div className="space-y-2 border-t pt-4"><Button className="w-full" disabled={lock || !valid || !videoUrl} onClick={onVideo}><Download /> Baixar vídeo legendado</Button><div className="flex gap-2"><Button variant="outline" className="flex-1" disabled={lock || !valid} onClick={onPng}><Download /> Kit PNG + tempos</Button><Button variant="outline" disabled={lock || !valid} onClick={() => saveBlob(new Blob([exportSrt(blocks)], { type: 'text/plain;charset=utf-8' }), 'legendas-corrigidas.srt')}>SRT</Button></div>{blocks.length > 0 && !valid && <p role="alert" className="text-sm text-destructive">Corrija textos vazios, tempos inválidos ou sobrepostos antes de baixar.</p>}</div>;
}
