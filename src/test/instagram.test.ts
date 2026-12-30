import { describe, expect, it } from "vitest";
import { externalPostToRow, formatoFromMedia, normalizeUsername, parsePostLink, shortcodeDate } from "@/lib/instagram";

describe("Criadores", () => {
  it("aceita usuário, arroba e link de perfil", () => {
    expect(normalizeUsername(" @EntreOHype ")).toBe("entreohype");
    expect(normalizeUsername("https://www.instagram.com/entreohype/?hl=pt")).toBe("entreohype");
    expect(normalizeUsername("instagram.com/entreohype")).toBe("entreohype");
  });
  it("não trata publicações ou outros sites como perfis", () => {
    expect(normalizeUsername("https://instagram.com/reel/abc/")).toBeNull();
    expect(normalizeUsername("https://fakeinstagram.com/entreohype/")).toBeNull();
    expect(normalizeUsername("https://instagram.com/p/")).toBeNull();
    expect(normalizeUsername("nome com espaço")).toBeNull();
  });
  it("separa os formatos informados pela Meta", () => {
    expect(formatoFromMedia("VIDEO", "REELS")).toBe("reels");
    expect(formatoFromMedia("VIDEO", "FEED")).toBe("video");
    expect(formatoFromMedia("CAROUSEL_ALBUM")).toBe("carrossel");
    expect(formatoFromMedia("IMAGE")).toBe("foto");
  });
  it("lê links de publicação e de Reels, com ou sem o perfil no endereço", () => {
    expect(parsePostLink("https://www.instagram.com/reel/DSabc123XYZ/?igsh=x")).toEqual({ shortcode: "DSabc123XYZ", kind: "reel", username: null, permalink: "https://www.instagram.com/reel/DSabc123XYZ/" });
    expect(parsePostLink("instagram.com/omelete/p/DSabc123XYZ/")?.username).toBe("omelete");
    expect(parsePostLink("https://www.instagram.com/omelete/")).toBeNull();
    expect(parsePostLink("https://fakeinstagram.com/p/DSabc123XYZ/")).toBeNull();
  });
  it("descobre a data da publicação pelo código do link", () => {
    // O "ovo" recordista do Instagram foi publicado em 4 de janeiro de 2019.
    expect(shortcodeDate("BsOGulcndj-")?.toISOString().slice(0, 10)).toBe("2019-01-04");
    expect(shortcodeDate("!!!")).toBeNull();
  });
  it("guarda publicações externas pelo código, sem duplicar o mesmo post", () => {
    const a = externalPostToRow("c1", { username: "omelete", link: "https://www.instagram.com/reel/BsOGulcndj-/", like_count: -1 });
    const b = externalPostToRow("c1", { username: "omelete", link: "https://instagram.com/omelete/reel/BsOGulcndj-/?x=1", formato: "reels", posted_at: "2026-12-01T10:00:00Z" });
    expect(a?.ig_media_id).toBe("sc:BsOGulcndj-");
    expect(b?.ig_media_id).toBe(a?.ig_media_id);
    expect(a?.formato).toBe("reels");
    expect(a?.like_count).toBeNull();
    expect(a?.posted_at.slice(0, 10)).toBe("2019-01-04");
    expect(b?.posted_at).toBe("2026-12-01T10:00:00.000Z");
    expect(externalPostToRow("c1", { username: "omelete", link: "https://www.instagram.com/omelete/" })).toBeNull();
  });
});
