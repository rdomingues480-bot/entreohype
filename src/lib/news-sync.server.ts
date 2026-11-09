import { parseFeed } from "./rss";

/** Fetches every active source feed and stores new articles. Single-flight via job_runs lock. */
export async function syncNews() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const now = new Date();
  const lockUntil = new Date(now.getTime() + 5 * 60_000).toISOString();

  const { data: locked } = await supabaseAdmin
    .from("job_runs")
    .update({ locked_until: lockUntil })
    .eq("job", "news")
    .or(`locked_until.is.null,locked_until.lt.${now.toISOString()}`)
    .select("job");
  if (!locked?.length) return { skipped: "locked" };

  const results: Record<string, number | string> = {};
  try {
    const { data: sources } = await supabaseAdmin.from("sources").select("*").eq("active", true);
    for (const s of sources ?? []) {
      try {
        const res = await fetch(s.feed_url, { headers: { "User-Agent": "Mozilla/5.0 (EntreOHype newsletter)" } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const items = parseFeed(await res.text(), s.name).slice(0, 40);
        if (items.length) {
          const { error } = await supabaseAdmin
            .from("articles")
            .upsert(items.map((i) => ({ ...i, source_id: s.id })), { onConflict: "url", ignoreDuplicates: true });
          if (error) throw new Error(error.message);
        }
        await supabaseAdmin.from("sources").update({ last_fetched_at: now.toISOString(), last_error: null }).eq("id", s.id);
        results[s.slug] = items.length;
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        results[s.slug] = `erro: ${msg}`;
        await supabaseAdmin.from("sources").update({ last_error: msg }).eq("id", s.id);
      }
    }
  } finally {
    await supabaseAdmin
      .from("job_runs")
      .update({ locked_until: null, last_run_at: new Date().toISOString(), last_result: results })
      .eq("job", "news");
  }
  return results;
}
