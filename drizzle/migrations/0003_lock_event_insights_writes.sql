DROP POLICY IF EXISTS "signed in insert insights" ON public.event_insights;
DROP POLICY IF EXISTS "signed in update insights" ON public.event_insights;
REVOKE INSERT, UPDATE, DELETE ON public.event_insights FROM authenticated, anon;
GRANT ALL ON public.event_insights TO service_role;