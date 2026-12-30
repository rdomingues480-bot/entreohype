import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireTeam } from "@/lib/team-auth";

export const getInstagramStatus = createServerFn({ method: "GET" })
  .middleware([requireTeam])
  .handler(async () => {
    const { getConnection } = await import("./instagram.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const conn = await getConnection();
    const { data: job } = await supabaseAdmin.from("job_runs").select("last_run_at,paused_reason").eq("job", "instagram").maybeSingle();
    const { data: ingest } = await supabaseAdmin.from("job_runs").select("last_run_at,last_result").eq("job", "creators-ingest").maybeSingle();
    const saved = (ingest?.last_result as { saved?: unknown } | null)?.saved;
    return {
      connected: !!conn,
      igUsername: conn?.ig_username ?? null,
      pageName: conn?.page_name ?? null,
      tokenExpiresAt: conn?.token_expires_at ?? null,
      lastRunAt: job?.last_run_at ?? null,
      pausedReason: job?.paused_reason ?? null,
      ingestReady: !!process.env["CREATORS_INGEST_SECRET"],
      ingestLastAt: ingest?.last_run_at ?? null,
      ingestLastSaved: typeof saved === "number" ? saved : null,
    };
  });

export const connectInstagram = createServerFn({ method: "POST" })
  .middleware([requireTeam])
  .inputValidator((d: unknown) => z.object({ token: z.string().trim().min(20).max(2000) }).parse(d))
  .handler(async ({ data }) => {
    const { resolveConnection, friendlyGraphError } = await import("./instagram.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    try {
      const c = await resolveConnection(data.token);
      const { error } = await supabaseAdmin.from("instagram_connection").upsert({
        id: 1,
        ig_user_id: c.igUserId,
        ig_username: c.igUsername,
        page_id: c.pageId,
        page_name: c.pageName,
        page_token: c.pageToken,
        token_expires_at: c.expiresAt,
        connected_at: new Date().toISOString(),
      });
      if (error) throw new Error(error.message);
      await supabaseAdmin.from("job_runs").update({ paused_reason: null }).eq("job", "instagram");
      return { ok: true as const, igUsername: c.igUsername, pageName: c.pageName, expiresAt: c.expiresAt };
    } catch (e) {
      return { ok: false as const, error: friendlyGraphError(e) };
    }
  });

export const disconnectInstagram = createServerFn({ method: "POST" })
  .middleware([requireTeam])
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("instagram_connection").delete().eq("id", 1);
    if (error) throw new Error("Não foi possível desconectar. Tente novamente.");
    return { ok: true };
  });

export const addCreator = createServerFn({ method: "POST" })
  .middleware([requireTeam])
  .inputValidator((d: unknown) =>
    z.object({ username: z.string().regex(/^[a-z0-9._]{1,30}$/), editoria: z.string().max(20).default("geral") }).parse(d),
  )
  .handler(async ({ data }) => {
    const { getConnection, syncOneCreator, friendlyGraphError } = await import("./instagram.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const conn = await getConnection();
    if (!conn) return { ok: false as const, error: "Conecte o Instagram primeiro." };
    const { data: row, error } = await supabaseAdmin
      .from("creators")
      .upsert({ username: data.username, editoria: data.editoria, active: true }, { onConflict: "username" })
      .select("id,username")
      .single();
    if (error || !row) return { ok: false as const, error: error?.message ?? "Não foi possível salvar." };
    try {
      const posts = await syncOneCreator(row, conn);
      return { ok: true as const, posts };
    } catch (e) {
      const msg = friendlyGraphError(e);
      // Keep the reference and any previously collected posts when Meta fails.
      await supabaseAdmin.from("creators").update({ last_error: msg }).eq("id", row.id);
      return { ok: false as const, error: msg };
    }
  });

export const syncCreatorsNow = createServerFn({ method: "POST" })
  .middleware([requireTeam])
  .handler(async () => {
    const { syncCreators } = await import("./instagram.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // A manual run clears an earlier pause so the user can retry.
    await supabaseAdmin.from("job_runs").update({ paused_reason: null }).eq("job", "instagram");
    return { result: await syncCreators() };
  });

export const getCreatorDashboard = createServerFn({ method: "GET" })
  .middleware([requireTeam])
  .inputValidator((d: unknown) => z.object({
    page: z.number().int().min(1).max(100000),
    cpage: z.number().int().min(1).max(100000),
    creator: z.string().uuid().optional(),
    formato: z.enum(["reels", "carrossel", "foto", "video"]).optional(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    let posts = db.from("creator_posts").select("id,creator_id,permalink,formato,caption,preview_url,media_url,media_type,like_count,comments_count,posted_at,analysis,creators(username)", { count: "exact" });
    if (data.creator) posts = posts.eq("creator_id", data.creator);
    if (data.formato) posts = posts.eq("formato", data.formato);
    const [creators, publications] = await Promise.all([
      db.from("creators").select("id,username,name,editoria,active,followers_count,last_synced_at,last_error", { count: "exact" }).order("created_at", { ascending: false }).order("id").range((data.cpage - 1) * 20, data.cpage * 20 - 1),
      posts.order("posted_at", { ascending: false }).order("id").range((data.page - 1) * 24, data.page * 24 - 1),
    ]);
    if (creators.error || publications.error) throw new Error("Não foi possível carregar os criadores. Tente novamente.");
    const { readAnalysis } = await import("./instagram");
    return { creators: creators.data ?? [], posts: (publications.data ?? []).map((p) => ({ ...p, analysis: readAnalysis(p.analysis) })), creatorCount: creators.count ?? 0, postCount: publications.count ?? 0 };
  });

export const setCreatorActive = createServerFn({ method: "POST" })
  .middleware([requireTeam])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), active: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("creators").update({ active: data.active }).eq("id", data.id);
    if (error) throw new Error("Não foi possível alterar o monitoramento.");
    return { ok: true };
  });

export const saveCreatorLink = createServerFn({ method: "POST" })
  .middleware([requireTeam])
  .inputValidator((d: unknown) =>
    z.object({
      link: z.string().trim().min(10).max(300),
      username: z.string().max(60).optional(),
      formato: z.enum(["reels", "carrossel", "foto", "video"]).optional(),
      caption: z.string().max(5000).optional(),
      observacoes: z.string().max(2000).optional(),
      analisar: z.boolean(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const { saveLink, analyzePost } = await import("./creator-refs.server");
    const saved = await saveLink(data);
    if (!saved.ok) return { ok: false as const, error: saved.error };
    if (!data.analisar) return { ok: true as const, analyzed: false, analysisError: null };
    const reading = await analyzePost(saved.id);
    return { ok: true as const, analyzed: reading.ok, analysisError: reading.ok ? null : reading.error };
  });

export const analyzeCreatorPost = createServerFn({ method: "POST" })
  .middleware([requireTeam])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { analyzePost } = await import("./creator-refs.server");
    return analyzePost(data.id);
  });
