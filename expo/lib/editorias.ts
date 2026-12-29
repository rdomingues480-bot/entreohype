// Editorias shared with the site. Brand accents keep dark ink on them in both appearances.
type Estilo = { label: string; chip: string; texto: string };

const INK = "text-[#1a0c02] dark:text-[#1a0c02]";

const ESTILOS: Record<string, Estilo> = {
  cinema: { label: "Cinema & Séries", chip: "bg-[#FF5C01] dark:bg-[#FF6B1A]", texto: INK },
  musica: { label: "Música", chip: "bg-[#EE30D0] dark:bg-[#EE30D0]", texto: INK },
  moda: { label: "Moda", chip: "bg-[#40E1D1] dark:bg-[#40E1D1]", texto: INK },
  games: { label: "Games & Geek", chip: "bg-[#EEDE33] dark:bg-[#EEDE33]", texto: INK },
  eventos: { label: "Eventos & Cultura Pop", chip: "bg-foreground", texto: "text-background" },
  feriado: { label: "Datas", chip: "bg-secondary", texto: "text-secondary-foreground" },
  geral: { label: "Geral", chip: "bg-secondary", texto: "text-secondary-foreground" },
};

const OUTRA: Estilo = { label: "Outra", chip: "bg-secondary", texto: "text-secondary-foreground" };

export function estiloDaEditoria(id: string): Estilo {
  return ESTILOS[id] ?? OUTRA;
}

/** Filters offered on the news screen, in the order the site lists them. */
export const FILTROS_DE_NOTICIAS = [
  { id: "", label: "Tudo" },
  { id: "cinema", label: "Cinema & Séries" },
  { id: "musica", label: "Música" },
  { id: "moda", label: "Moda" },
  { id: "games", label: "Games & Geek" },
] as const;
