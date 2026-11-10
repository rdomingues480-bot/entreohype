import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/AppShell";

export const Route = createFileRoute("/_authenticated/ideias")({
  head: () => ({
    meta: [
      { title: "Ideias da Love — Entre o Hype e a Crítica" },
      { name: "description", content: "Ideias com roteiro e formato prontos, cruzando notícias, formatos e cronograma." },
      { property: "og:title", content: "Ideias da Love — Entre o Hype e a Crítica" },
      { property: "og:description", content: "Ideias com roteiro e formato prontos, cruzando notícias, formatos e cronograma." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ComingSoon step={4} title="Ideias da Love" text="Ideias com roteiro e formato prontos, cruzando notícias, formatos e cronograma." />,
});
