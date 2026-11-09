CREATE TABLE public.sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  feed_url text NOT NULL,
  editoria text NOT NULL DEFAULT 'cinema',
  active boolean NOT NULL DEFAULT true,
  last_fetched_at timestamptz,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.sources TO authenticated;
GRANT ALL ON public.sources TO service_role;
ALTER TABLE public.sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "signed in read sources" ON public.sources FOR SELECT TO authenticated USING (true);

CREATE TABLE public.articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id uuid NOT NULL REFERENCES public.sources(id) ON DELETE CASCADE,
  url text NOT NULL UNIQUE,
  title text NOT NULL,
  summary text,
  image_url text,
  author text,
  published_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX articles_published_idx ON public.articles (published_at DESC);
GRANT SELECT ON public.articles TO authenticated;
GRANT ALL ON public.articles TO service_role;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "signed in read articles" ON public.articles FOR SELECT TO authenticated USING (true);

CREATE TABLE public.job_runs (
  job text PRIMARY KEY,
  locked_until timestamptz,
  paused_reason text,
  last_run_at timestamptz,
  last_result jsonb
);
GRANT SELECT ON public.job_runs TO authenticated;
GRANT ALL ON public.job_runs TO service_role;
ALTER TABLE public.job_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "signed in read jobs" ON public.job_runs FOR SELECT TO authenticated USING (true);

INSERT INTO public.sources (slug, name, feed_url, editoria) VALUES
('omelete','Omelete','https://news.google.com/rss/search?q=site:omelete.com.br+when:2d&hl=pt-BR&gl=BR&ceid=BR:pt-419','cinema'),
('variety','Variety','https://variety.com/feed/','cinema'),
('deadline','Deadline','https://deadline.com/feed/','cinema'),
('thr','The Hollywood Reporter','https://www.hollywoodreporter.com/feed/','cinema'),
('ew','Entertainment Weekly','https://news.google.com/rss/search?q=site:ew.com+when:2d&hl=en-US&gl=US&ceid=US:en','cinema'),
('billboard','Billboard','https://www.billboard.com/feed/','musica'),
('rollingstone','Rolling Stone','https://www.rollingstone.com/feed/','musica'),
('vogue','Vogue','https://www.vogue.com/feed/rss','moda');
INSERT INTO public.job_runs (job) VALUES ('news');