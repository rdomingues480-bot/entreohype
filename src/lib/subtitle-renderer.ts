import { COLORS, displayedWords, wordAt, type SubtitleBlock } from './subtitles';
export type SubtitleStyle = { font: 'Montserrat' | 'Poppins' | 'Anton' | 'Oswald'; size: number; y: number; mode: 'phrase' | 'word' };
export const DEFAULT_SUBTITLE_STYLE: SubtitleStyle = { font: 'Montserrat', size: 5.5, y: 72, mode: 'phrase' };
function token(name: string) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
export function drawSubtitle(ctx: CanvasRenderingContext2D, block: SubtitleBlock, time: number, style: SubtitleStyle) {
  const { width, height } = ctx.canvas;
  const all = displayedWords(block);
  const active = wordAt(block, time);
  const entries = all.flatMap((text, i) => style.mode === 'word' && i !== active ? [] : [{ text, i }]);
  let size = width * style.size / 100;
  const fontFor = (i: number, s: number) => `800 ${s}px "${block.highlights.find(h => h.word === i && h.approved)?.font ?? style.font}"`;
  const measure = () => entries.map(e => { ctx.font = fontFor(e.i, size); return ctx.measureText(e.text).width; });
  let measures = measure();
  let total = measures.reduce((a, b) => a + b, 0) + Math.max(0, entries.length - 1) * size * .27;
  if (total > width * .85) { size *= width * .85 / total; measures = measure(); total = measures.reduce((a, b) => a + b, 0) + Math.max(0, entries.length - 1) * size * .27; }
  let x = (width - total) / 2;
  const y = height * style.y / 100;
  entries.forEach((e, n) => {
    const highlight = block.highlights.find(h => h.word === e.i && h.approved);
    const localProgress = Math.max(0, (time - block.start) / (block.end - block.start) * all.length - e.i);
    const entering = e.i === active && localProgress < .4;
    const scale = highlight && entering && highlight.animation === 'pop' ? 1 + .1 * Math.sin(localProgress / .4 * Math.PI) : highlight && entering && highlight.animation === 'zoom' ? .9 + .1 * localProgress / .4 : 1;
    ctx.save();
    ctx.translate(x + (measures[n] ?? 0) / 2, y);
    ctx.scale(scale, scale);
    ctx.font = fontFor(e.i, size); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.globalAlpha = highlight && entering && highlight.animation === 'fade' ? .5 + .5 * localProgress / .4 : 1;
    ctx.strokeStyle = token('--kit-ink'); ctx.lineWidth = size * .12;
    ctx.fillStyle = token(highlight ? COLORS[highlight.color].token : '--kit-paper');
    ctx.strokeText(e.text, 0, 0); ctx.fillText(e.text, 0, 0);
    if (e.i === active && style.mode === 'phrase') { ctx.fillRect(-(measures[n] ?? 0) / 2, size * .65, measures[n] ?? 0, size * .055); }
    ctx.restore(); x += (measures[n] ?? 0) + size * .27;
  });
}
export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob> { return new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Não foi possível gerar o PNG.')), 'image/png')); }
export async function renderSubtitledVideo(url: string, blocks: SubtitleBlock[], style: SubtitleStyle, progress: (n: number) => void) {
  if (typeof MediaRecorder === 'undefined') throw new Error('Este navegador não exporta vídeo. Use Chrome no computador ou baixe os PNGs.');
  const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
  if (!mime) throw new Error('Este navegador não suporta a exportação WebM.');
  const video = document.createElement('video'); video.src = url; video.playsInline = true; video.preload = 'auto';
  const audio = new AudioContext(); let stream: MediaStream | null = null; let frame = 0;
  try {
    await new Promise<void>((resolve, reject) => { video.onloadedmetadata = () => resolve(); video.onerror = () => reject(new Error('Não consegui abrir esse vídeo.')); });
    if (!Number.isFinite(video.duration) || video.duration <= 0) throw new Error('Duração inválida do vídeo.');
    const canvas = document.createElement('canvas'); const scale = Math.min(1, 1080 / video.videoWidth, 1920 / video.videoHeight);
    canvas.width = Math.max(2, Math.round(video.videoWidth * scale / 2) * 2); canvas.height = Math.max(2, Math.round(video.videoHeight * scale / 2) * 2);
    const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Seu navegador não pode gerar o vídeo.');
    const destination = audio.createMediaStreamDestination(); audio.createMediaElementSource(video).connect(destination); await audio.resume();
    stream = canvas.captureStream(30); destination.stream.getAudioTracks().forEach(track => stream?.addTrack(track));
    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8000000 }); const chunks: Blob[] = [];
    const completed = new Promise<Blob>((resolve, reject) => { recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); }; recorder.onerror = () => reject(new Error('A exportação falhou; tente novamente.')); recorder.onstop = () => resolve(new Blob(chunks, { type: mime })); });
    const draw = () => { ctx.drawImage(video, 0, 0, canvas.width, canvas.height); const time = video.currentTime * 1000; const block = blocks.find(b => time >= b.start && time < b.end); if (block) drawSubtitle(ctx, block, time, style); progress(video.currentTime / video.duration); if (!video.ended) frame = requestAnimationFrame(draw); };
    video.onended = () => { cancelAnimationFrame(frame); recorder.stop(); };
    recorder.start(1000);
    try { await video.play(); draw(); return await completed; } catch (error) { if (recorder.state !== 'inactive') recorder.stop(); throw error; }
  } finally { cancelAnimationFrame(frame); video.pause(); video.removeAttribute('src'); video.load(); stream?.getTracks().forEach(t => t.stop()); await audio.close(); }
}
