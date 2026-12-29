<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- News sync runs server-side in `src/lib/news-sync.server.ts`, triggered by the managed cron route `/api/public/cron/news` and the "Atualizar agora" server fn; it uses the `job_runs` row lock so runs never overlap.
- Feeds without native RSS use Google News RSS (`site:` query) as the free source; paid scrapers (Apify) are not allowed.
- Google Agenda goes through the connector gateway only in `src/lib/calendar.server.ts`, exposed via auth-protected server fns in `calendar.functions.ts`; editoria comes from the event's private `editoria` property first, then holiday calendar, then Love's AI reading, then keywords (`src/lib/calendar.ts`), so app-created events keep their tag.
- Love's agenda reading lives in `src/lib/love-agenda.server.ts` (server fn in `love.functions.ts`): Responses model classifies, Gemini with Google Search researches only low-confidence items, results are cached in `event_insights` by a hash of the event's normalized title+notes so each event is analyzed once; 402/403 pauses it via the `job_runs` row `love-agenda` until the user retries.
- Web photo fallback (music/events) uses free Wikimedia Commons in `web-photos.functions.ts`; X connector was declined by the user.
- TMDB photo search lives in `src/lib/tmdb.server.ts` behind auth-protected server fns in `tmdb.functions.ts`; the key (`TMDB_API_KEY`, v3 key or v4 token) never reaches the browser; Studio exports PNGs in the browser with html-to-image.
- Photo carousel layouts live in `PhotoCarouselArt` with percentage-based, per-slide text positions from `studio-layout`; preview and PNG export share the same renderer so dragging remains resolution-independent.
- Love's caption/SEO expert lives in `src/lib/love-seo.server.ts` (server fns in `love-seo.functions.ts`), shown as `SeoPanel` inside Estúdio; it reuses the agenda's Responses provider.

- CapCut overlays are client-rendered in `CapCutKit` with the same artwork renderer for preview and transparent PNG export; batch exports serialize canvases into a ZIP to avoid browser multi-download limits and memory spikes.
- Video subtitles use the browser-safe `srt-parser-2` parser, authenticated SDK-backed Love review, and a shared canvas renderer for preview/PNG/local WebM burn-in; only approved emphasis is exported, SRT is plain text, and intra-cue timing is explicitly estimated without audio alignment.
- The phone app in `expo/` shares the site's Lovable Cloud accounts and data; it reads only through zod operations under `src/routes/api/public/` (generated `expo/lib/api.gen.ts`), and its agenda operation uses Love's cached `event_insights` only, so the phone never triggers AI spend.
- The panel is private to team accounts (`user_roles` role `admin`, checked by `has_role`): every table policy uses it, every `createServerFn` uses `requireTeam` from `src/lib/team-auth.ts` instead of `requireSupabaseAuth`, and phone operations that reach anything outside row-level rules check `has_role` in the handler; sign-up stays disabled.
