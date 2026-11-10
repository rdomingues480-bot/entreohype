import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/AppShell";

export const Route = createFileRoute("/_authenticated/cronograma")({
  head: () => ({
    meta: [
      { title: "Cronograma — Entre o Hype e a Crítica" },
      { name: "description", content: "Sua Google Agenda em visão dia, semana e mês, ligada às ideias." },
      { property: "og:title", content: "Cronograma — Entre o Hype e a Crítica" },
      { property: "og:description", content: "Sua Google Agenda em visão dia, semana e mês, ligada às ideias." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ComingSoon step={3} title="Cronograma" text="Sua Google Agenda em visão dia, semana e mês, ligada às ideias." />,
});
