import { describe, expect, it } from 'vitest';
import { displayedWords, exportSrt, readSubtitles, splitCues, wordAt, type SubtitleBlock } from '@/lib/subtitles';
const input = '1\n00:00:01,000 --> 00:00:05,000\nPedro Pascal volta em grande estilo\n\n2\n00:00:06,000 --> 00:00:08,000\nVisionquest é Marvel\n';
describe('legendas dinâmicas', () => {
  it('preserva os limites e pausas originais do SRT', () => {
    const parsed = readSubtitles(input); const blocks = splitCues(parsed.cues, 3);
    expect(parsed.estimated).toBe(false); expect(blocks.map(b => [b.start, b.end])).toEqual([[1000, 3133], [3133, 5000], [6000, 8000]]);
  });
  it.each([1, 2, 3, 4])('limita os blocos a %i palavras sem perder texto', count => {
    const blocks = splitCues(readSubtitles(input).cues, count);
    expect(blocks.every(b => b.text.split(' ').length <= count)).toBe(true);
    expect(blocks.map(b => b.text).join(' ')).toBe('Pedro Pascal volta em grande estilo Visionquest é Marvel');
  });
  it('não exporta sugestões sem aprovação e aplica caixa alta somente na palavra aprovada', () => {
    const b: SubtitleBlock = { id: '0', start: 1000, end: 3000, text: 'Pedro Pascal volta', highlights: [{ word: 1, approved: false, upper: true, color: 'orange', font: 'Anton', animation: 'pop', reason: 'Nome' }] };
    expect(displayedWords(b)).toEqual(['Pedro', 'Pascal', 'volta']);
    expect(exportSrt([b])).toContain('Pedro Pascal volta');
    const approved = { ...b, highlights: b.highlights.map(h => ({ ...h, approved: true })) };
    expect(exportSrt([approved])).toContain('Pedro PASCAL volta');
    expect(exportSrt([approved])).not.toContain('<font');
  });
  it('marca texto sem tempos como estimado e respeita a duração escolhida', () => {
    const parsed = readSubtitles('GTA 6 chegou', 12); expect(parsed.estimated).toBe(true); expect(parsed.cues[0]?.end).toBe(12000);
  });
  it('muda a palavra ativa ao longo do bloco', () => {
    const block = { id: '0', start: 0, end: 3000, text: 'GTA 6 chegou' };
    expect([wordAt(block, 100), wordAt(block, 1100), wordAt(block, 2100)]).toEqual([0, 1, 2]);
  });
  it('recusa SRT com tempos sobrepostos', () => {
    expect(() => readSubtitles('1\n00:00:01,000 --> 00:00:04,000\nGTA\n\n2\n00:00:03,000 --> 00:00:05,000\nMarvel')).toThrow();
  });
});
