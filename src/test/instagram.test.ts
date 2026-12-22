import { describe, expect, it } from "vitest";
import { formatoFromMedia, normalizeUsername } from "@/lib/instagram";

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
});