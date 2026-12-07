import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { reviewSubtitles } from './subtitles.server';
export const reviewVideoSubtitles = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ cues: z.array(z.object({ id: z.string().max(30), start: z.number().nonnegative(), end: z.number().positive(), text: z.string().min(1).max(5000) }).refine(c => c.end > c.start)).min(1).max(250), count: z.number().int().min(1).max(4), context: z.string().max(1500) }).refine(d => d.cues.reduce((n, c) => n + c.text.length, 0) <= 10000 && d.cues.every((c, i) => i === 0 || c.start >= (d.cues[i - 1]?.end ?? 0)), 'Use até 10 mil caracteres e tempos sem sobreposição.').parse(input))
  .handler(({ data }) => reviewSubtitles(data.cues, data.count, data.context));
