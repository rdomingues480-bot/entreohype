import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { syncCreators } from "@/lib/instagram.server";

export const Route = createFileRoute("/api/public/cron/instagram")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const result = await syncCreators();
        return Response.json({ success: true, result });
      },
    },
  },
});
