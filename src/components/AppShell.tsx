import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Newspaper, Users, Shapes, Sparkles, CalendarDays, ImageIcon, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/logo-laranja.jpeg.asset.json";

const NAV = [
  { to: "/newsletter", label: "Newsletter", icon: Newspaper },
  { to: "/criadores", label: "Criadores", icon: Users },
  { to: "/formatos", label: "Formatos", icon: Shapes },
  { to: "/cronograma", label: "Cronograma", icon: CalendarDays },
  { to: "/ideias", label: "Ideias da Love", icon: Sparkles },
  { to: "/estudio", label: "Estúdio", icon: ImageIcon },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <Link to="/newsletter" className="shrink-0">
            <img src={logo.url} alt="Entre o Hype e a Crítica" className="h-11 w-11 rounded-xl object-cover" />
          </Link>
          <nav className="flex flex-1 gap-1 overflow-x-auto">
            {NAV.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                activeProps={{ className: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground" }}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            ))}
          </nav>
          <button onClick={signOut} aria-label="Sair" className="rounded-full p-2 text-muted-foreground hover:bg-accent">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}

export function ComingSoon({ title, text, step }: { title: string; text: string; step: number }) {
  return (
    <div className="rounded-3xl border-2 border-dashed border-primary/30 bg-accent/40 p-10 text-center">
      <p className="text-sm font-bold uppercase tracking-widest text-primary">Etapa {step}</p>
      <h1 className="mt-2 text-4xl text-primary">{title}</h1>
      <p className="mx-auto mt-3 max-w-lg text-muted-foreground">{text}</p>
    </div>
  );
}
