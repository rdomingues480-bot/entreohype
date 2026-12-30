import { createFileRoute } from "@tanstack/react-router";
import { activeUsernames, ingestExternal, ingestSchema } from "@/lib/creator-refs.server";

// Door for the collector that runs outside the site: it reads the monitored profiles and delivers their posts.
// Not called by the phone app. The caller proves itself with the shared CREATORS_INGEST_SECRET.
async function rejectCaller(request: Request): Promise<Response | null> {
  const secret = process.env["CREATORS_INGEST_SECRET"];
  if (!secret) return new Response("Collector secret is not configured", { status: 503 });
  const token = /^Bearer ([^\s,]+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!token) return new Response("Unauthorized", { status: 401 });
  const { createHash, timingSafeEqual } = await import("node:crypto");
  const digest = (v: string) => createHash("sha256").update(v, "utf8").digest();
  return timingSafeEqual(digest(token), digest(secret)) ? null : new Response("Unauthorized", { status: 401 });
}

export const Route = createFileRoute("/api/public/criadores/coleta")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const denied = await rejectCaller(request);
        if (denied) return denied;
        return Response.json({ usernames: await activeUsernames() });
      },
      POST: async ({ request }) => {
        const denied = await rejectCaller(request);
        if (denied) return denied;
        const raw = await request.text();
        if (raw.length > 2_000_000) return new Response("Payload too large", { status: 413 });
        let json: unknown;
        try { json = JSON.parse(raw); } catch { return Response.json({ error: "JSON inválido" }, { status: 400 }); }
        const parsed = ingestSchema.safeParse(json);
        if (!parsed.success) return Response.json({ error: "Formato inválido", issues: parsed.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`) }, { status: 400 });
        try {
          return Response.json({ success: true, ...(await ingestExternal(parsed.data)) });
        } catch (e) {
          console.error("creators-ingest", e);
          return Response.json({ error: "Não foi possível salvar agora." }, { status: 500 });
        }
      },
    },
  },
});
