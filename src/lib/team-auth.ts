import { createMiddleware } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * The panel is private to the owner's team accounts (role "admin" in user_roles).
 * Being signed in is not enough: every server function goes through this check.
 */
export const requireTeam = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ next, context }) => {
    const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error || data !== true) throw new Error("Unauthorized: esta conta não faz parte da equipe.");
    return next();
  });
