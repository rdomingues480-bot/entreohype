import { createFileRoute, Link } from "@tanstack/react-router";
import logo from "@/assets/logo-laranja.jpeg.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Entre o Hype e a Crítica — Central de Conteúdo" },
      { name: "description", content: "Notícias, criadores, ideias e posts de cultura pop num só lugar." },
      { property: "og:title", content: "Entre o Hype e a Crítica" },
      { property: "og:description", content: "Notícias, criadores, ideias e posts de cultura pop num só lugar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-background px-6 text-center">
      <img src={logo.url} alt="Entre o Hype e a Crítica" className="w-64 rounded-3xl shadow-xl sm:w-80" />
      <p className="max-w-md text-lg text-muted-foreground">
        Sua central de conteúdo: newsletter automática, formatos dos criadores e ideias da <span className="font-display text-primary">Love</span>.
      </p>
      <Link to="/newsletter" className="rounded-full bg-primary px-8 py-3 font-bold text-primary-foreground shadow-lg transition-transform hover:scale-105">
        Entrar
      </Link>
    </div>
  );
}
