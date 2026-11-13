const BASE = "https://api.themoviedb.org/3";

export type TmdbKind = "movie" | "tv" | "person";
export type TmdbResult = { id: number; kind: TmdbKind; name: string; detail: string | null; image: string | null };
export type TmdbImage = { path: string; kind: "poster" | "backdrop" | "profile" | "still"; width: number; height: number };

function key() {
  const k = process.env["TMDB_API_KEY"];
  if (!k) throw new Error("TMDB_NOT_CONFIGURED");
  return k.trim();
}

async function tmdb<T>(path: string, params: Record<string, string>): Promise<T> {
  const k = key();
  const url = new URL(BASE + path);
  for (const [a, b] of Object.entries(params)) url.searchParams.set(a, b);
  const headers: Record<string, string> = { accept: "application/json" };
  // v4 read token (JWT) goes in the header; v3 key goes in the query string.
  if (k.startsWith("eyJ")) headers["Authorization"] = `Bearer ${k}`;
  else url.searchParams.set("api_key", k);
  const res = await fetch(url, { headers });
  if (res.status === 401) throw new Error("TMDB_INVALID_KEY");
  if (!res.ok) throw new Error(`TMDB ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return (await res.json()) as T;
}

type Multi = {
  results: Array<{
    id: number;
    media_type: string;
    title?: string;
    name?: string;
    release_date?: string;
    first_air_date?: string;
    poster_path?: string | null;
    profile_path?: string | null;
    known_for_department?: string;
    popularity?: number;
  }>;
};

export async function searchMulti(query: string): Promise<TmdbResult[]> {
  const data = await tmdb<Multi>("/search/multi", { query, language: "pt-BR", include_adult: "false" });
  return data.results
    .filter((r) => r.media_type === "movie" || r.media_type === "tv" || r.media_type === "person")
    .slice(0, 8)
    .map((r) => {
      const kind = r.media_type as TmdbKind;
      const year = (r.release_date || r.first_air_date || "").slice(0, 4);
      const detail =
        kind === "person"
          ? r.known_for_department === "Acting" ? "Elenco" : (r.known_for_department ?? "Pessoa")
          : `${kind === "movie" ? "Filme" : "Série"}${year ? ` · ${year}` : ""}`;
      return { id: r.id, kind, name: r.title ?? r.name ?? "", detail, image: (kind === "person" ? r.profile_path : r.poster_path) ?? null };
    });
}

type Img = { file_path: string; width: number; height: number; vote_average?: number };

export async function listImages(kind: TmdbKind, id: number): Promise<TmdbImage[]> {
  if (kind === "person") {
    const d = await tmdb<{ profiles: Img[] }>(`/person/${id}/images`, {});
    const tagged = await tmdb<{ results: Array<{ file_path: string; width: number; height: number; media?: { backdrop_path?: string | null } }> }>(
      `/person/${id}/tagged_images`,
      { page: "1" },
    ).catch(() => ({ results: [] }));
    return [
      ...d.profiles.map((p) => ({ path: p.file_path, kind: "profile" as const, width: p.width, height: p.height })),
      ...tagged.results.map((p) => ({ path: p.file_path, kind: "still" as const, width: p.width, height: p.height })),
    ].slice(0, 40);
  }
  const d = await tmdb<{ posters: Img[]; backdrops: Img[] }>(`/${kind}/${id}/images`, { include_image_language: "pt,en,null" });
  return [
    ...d.backdrops.slice(0, 24).map((p) => ({ path: p.file_path, kind: "backdrop" as const, width: p.width, height: p.height })),
    ...d.posters.slice(0, 16).map((p) => ({ path: p.file_path, kind: "poster" as const, width: p.width, height: p.height })),
  ];
}
