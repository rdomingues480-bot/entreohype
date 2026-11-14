import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getInstagramStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { getConnection } = await import("./instagram.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const conn = await getConnection();
    const { data: job } = await supabaseAdmin.from("job_runs").select("last_run_at,paused_reason").eq("job", "instagram").maybeSingle();
    return {
      connected: !!conn,
      igUsername: conn?.ig_username ?? null,
      pageName: conn?.page_name ?? null,
      tokenExpiresAt: conn?.token_expires_at ?? null,
      lastRunAt: job?.last_run_at ?? null,
      pausedReason: job?.paused_reason ?? null,
    };
  });

export const connectInstagram = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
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
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("instagram_connection").delete().eq("id", 1);
    return { ok: true };
  });

export const addCreator = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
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
      await supabaseAdmin.from("creators").delete().eq("id", row.id);
      return { ok: false as const, error: msg };
    }
  });

export const syncCreatorsNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { syncCreators } = await import("./instagram.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // A manual run clears an earlier pause so the user can retry.
    await supabaseAdmin.from("job_runs").update({ paused_reason: null }).eq("job", "instagram");
    return { result: await syncCreators() };
  });
