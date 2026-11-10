import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/AppShell";

export const Route = createFileRoute("/_authenticated/criadores")({
  head: () => ({
    meta: [
      { title: "Criadores — Entre o Hype e a Crítica" },
      { name: "description", content: "Aqui a Love vai coletar e analisar os posts dos criadores: formato, roteiro, edição e assunto." },
      { property: "og:title", content: "Criadores — Entre o Hype e a Crítica" },
      { property: "og:description", content: "Aqui a Love vai coletar e analisar os posts dos criadores: formato, roteiro, edição e assunto." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ComingSoon step={2} title="Criadores" text="Aqui a Love vai coletar e analisar os posts dos criadores: formato, roteiro, edição e assunto." />,
});
