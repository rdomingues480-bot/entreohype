import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/AppShell";

export const Route = createFileRoute("/_authenticated/formatos")({
  head: () => ({
    meta: [
      { title: "Biblioteca de formatos — Entre o Hype e a Crítica" },
      { name: "description", content: "Os padrões aprendidos com os criadores, com exemplos." },
      { property: "og:title", content: "Biblioteca de formatos — Entre o Hype e a Crítica" },
      { property: "og:description", content: "Os padrões aprendidos com os criadores, com exemplos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ComingSoon step={2} title="Biblioteca de formatos" text="Os padrões aprendidos com os criadores, com exemplos." />,
});
