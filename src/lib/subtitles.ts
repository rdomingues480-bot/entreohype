import SrtParser from 'srt-parser-2';

export type Cue = { id: string; start: number; end: number; text: string };
export type Highlight = { word: number; approved: boolean; upper: boolean; color: 'orange' | 'yellow' | 'magenta' | 'turquoise'; font: 'Montserrat' | 'Poppins' | 'Anton' | 'Oswald'; animation: 'pop' | 'zoom' | 'fade' | 'none'; reason: string };
export type SubtitleBlock = Cue & { highlights: Highlight[] };
export const COLORS = { orange: { label: 'Laranja', token: '--kit-orange' }, yellow: { label: 'Amarelo', token: '--kit-yellow' }, magenta: { label: 'Magenta', token: '--kit-magenta' }, turquoise: { label: 'Turquesa', token: '--kit-turquoise' } } as const;
export const words = (text: string) => text.trim().split(/\s+/).filter(Boolean);
export function readSubtitles(input: string, duration = 30): { cues: Cue[]; estimated: boolean } {
  if (!input.trim()) throw new Error('Adicione as legendas primeiro.');
  if (input.includes('-->')) {
    const cues: Cue[] = new SrtParser().fromSrt(input.replace(/^\uFEFF/, '')).map((node, i) => ({ id: String(i), start: Math.round(node.startSeconds * 1000), end: Math.round(node.endSeconds * 1000), text: node.text.replace(/<[^>]*>/g, '').replace(/\{[^}]*\}/g, '').trim() }));
    if (!cues.length || cues.some(c => !c.text || c.start < 0 || c.end <= c.start) || cues.some((c, i) => i > 0 && c.start < (cues[i - 1]?.end ?? 0))) throw new Error('Confira o SRT: os tempos devem ser válidos, em ordem e sem sobreposição.');
    return { cues, estimated: false };
  }
  const text = input.trim().replace(/\s+/g, ' ');
  return { cues: [{ id: '0', start: 0, end: Math.round(duration * 1000), text }], estimated: true };
}
// Without audio alignment, distribute time by word length, keeping each original cue boundary.
export function splitCues(cues: Cue[], count: number): SubtitleBlock[] {
  const size = Math.max(1, Math.min(4, Math.round(count)));
  return cues.flatMap(cue => {
    const tokens = words(cue.text);
    const total = tokens.reduce((n, w) => n + w.length, 0);
    let consumed = 0;
    return Array.from({ length: Math.ceil(tokens.length / size) }, (_, i) => {
      const group = tokens.slice(i * size, (i + 1) * size);
      const start = cue.start + Math.round((cue.end - cue.start) * consumed / total);
      consumed += group.reduce((n, w) => n + w.length, 0);
      const end = i === Math.ceil(tokens.length / size) - 1 ? cue.end : cue.start + Math.round((cue.end - cue.start) * consumed / total);
      if (end <= start) throw new Error('Tempo insuficiente para dividir a legenda; use blocos maiores.');
      return { id: `${cue.id}-${i}`, start, end, text: group.join(' '), highlights: [] };
    });
  });
}
export function displayedWords(block: SubtitleBlock) {
  return words(block.text).map((word, i) => block.highlights.some(h => h.word === i && h.approved && h.upper) ? word.toLocaleUpperCase('pt-BR') : word);
}
export function exportSrt(blocks: SubtitleBlock[]) {
  const format = (ms: number) => `${Math.floor(ms / 3600000).toString().padStart(2, '0')}:${Math.floor(ms / 60000 % 60).toString().padStart(2, '0')}:${Math.floor(ms / 1000 % 60).toString().padStart(2, '0')},${Math.round(ms % 1000).toString().padStart(3, '0')}`;
  return new SrtParser().toSrt(blocks.map((b, i) => ({ id: String(i + 1), startTime: format(b.start), startSeconds: b.start / 1000, endTime: format(b.end), endSeconds: b.end / 1000, text: displayedWords(b).join(' ') })));
}
export function wordAt(block: Cue, time: number): number {
  return Math.min(words(block.text).length - 1, Math.max(0, Math.floor((time - block.start) / (block.end - block.start) * words(block.text).length)));
}
export const timestamp = (ms: number) => `${Math.floor(ms / 60000).toString().padStart(2, '0')}:${(ms / 1000 % 60).toFixed(2).padStart(5, '0')}`;
