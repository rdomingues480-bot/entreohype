import { createServerFn } from "@tanstack/react-start";
import { requireTeam } from "@/lib/team-auth";

export const refreshNews = createServerFn({ method: "POST" })
  .middleware([requireTeam])
  .handler(async () => {
    const { syncNews } = await import("./news-sync.server");
    return { result: await syncNews() };
  });
