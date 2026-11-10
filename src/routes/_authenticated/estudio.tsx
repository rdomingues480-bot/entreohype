import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/AppShell";

export const Route = createFileRoute("/_authenticated/estudio")({
  head: () => ({
    meta: [
      { title: "Estúdio de posts — Entre o Hype e a Crítica" },
      { name: "description", content: "Posts estáticos e carrosséis com fotos dos filmes, séries e pessoas citados." },
      { property: "og:title", content: "Estúdio de posts — Entre o Hype e a Crítica" },
      { property: "og:description", content: "Posts estáticos e carrosséis com fotos dos filmes, séries e pessoas citados." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ComingSoon step={5} title="Estúdio de posts" text="Posts estáticos e carrosséis com fotos dos filmes, séries e pessoas citados." />,
});
