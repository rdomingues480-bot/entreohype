CREATE TABLE public.event_insights (
  signature text PRIMARY KEY,
  title text NOT NULL,
  editoria text NOT NULL,
  contexto text,
  pesquisado boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.event_insights TO authenticated;
GRANT ALL ON public.event_insights TO service_role;
ALTER TABLE public.event_insights ENABLE ROW LEVEL SECURITY;
CREATE POLICY "signed in read insights" ON public.event_insights FOR SELECT TO authenticated USING (true);
CREATE POLICY "signed in insert insights" ON public.event_insights FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "signed in update insights" ON public.event_insights FOR UPDATE TO authenticated USING (true) WITH CHECK (true);