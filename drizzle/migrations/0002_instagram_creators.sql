CREATE TABLE public.instagram_connection (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  ig_user_id text NOT NULL,
  ig_username text,
  page_id text NOT NULL,
  page_name text,
  page_token text NOT NULL,
  user_token text,
  token_expires_at timestamptz,
  connected_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.instagram_connection TO service_role;
ALTER TABLE public.instagram_connection ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.creators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text NOT NULL UNIQUE,
  name text,
  biography text,
  profile_picture_url text,
  followers_count bigint,
  media_count bigint,
  editoria text NOT NULL DEFAULT 'geral',
  active boolean NOT NULL DEFAULT true,
  last_synced_at timestamptz,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE, DELETE ON public.creators TO authenticated;
GRANT ALL ON public.creators TO service_role;
ALTER TABLE public.creators ENABLE ROW LEVEL SECURITY;
CREATE POLICY "signed in read creators" ON public.creators FOR SELECT TO authenticated USING (true);
CREATE POLICY "signed in update creators" ON public.creators FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "signed in delete creators" ON public.creators FOR DELETE TO authenticated USING (true);

CREATE TABLE public.creator_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid NOT NULL REFERENCES public.creators(id) ON DELETE CASCADE,
  ig_media_id text NOT NULL UNIQUE,
  permalink text,
  media_type text NOT NULL,
  media_product_type text,
  formato text NOT NULL,
  caption text,
  media_url text,
  preview_url text,
  like_count bigint,
  comments_count bigint,
  posted_at timestamptz NOT NULL,
  analysis jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX creator_posts_posted_idx ON public.creator_posts (posted_at DESC);
CREATE INDEX creator_posts_creator_idx ON public.creator_posts (creator_id);
GRANT SELECT ON public.creator_posts TO authenticated;
GRANT ALL ON public.creator_posts TO service_role;
ALTER TABLE public.creator_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "signed in read creator posts" ON public.creator_posts FOR SELECT TO authenticated USING (true);

INSERT INTO public.job_runs (job) VALUES ('instagram') ON CONFLICT (job) DO NOTHING;