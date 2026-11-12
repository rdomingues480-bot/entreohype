import { describe, expect, it } from "vitest";
import { classifyEditoria, eventDayKeys, insightText, viewRange, toKey } from "@/lib/calendar";

describe("Cronograma editorial", () => {
  it("all-day event end date is exclusive (Oct 21–24 covers 21, 22, 23)", () => {
    expect(eventDayKeys({ allDay: true, start: "2026-10-21", end: "2026-10-24" })).toEqual(["2026-10-21", "2026-10-22", "2026-10-23"]);
  });

  it("single all-day event covers only its own day", () => {
    expect(eventDayKeys({ allDay: true, start: "2026-10-30", end: "2026-10-31" })).toEqual(["2026-10-30"]);
  });

  it("music events go to the music editoria", () => {
    expect(classifyEditoria({ title: "Show da Anitta no Rock in Rio" })).toBe("musica");
  });

  it("film premieres go to cinema", () => {
    expect(classifyEditoria({ title: "Estreia de Duna nos cinemas" })).toBe("cinema");
  });

  it("episode codes like 3x01 go to cinema", () => {
    expect(classifyEditoria({ title: "ANÉIS DO PODER 3X01 E 3X02" })).toBe("cinema");
  });

  it("explicit editoria tag wins over keywords", () => {
    expect(classifyEditoria({ title: "Estreia do filme", editoriaTag: "moda" })).toBe("moda");
  });

  it("holiday calendar events are dates", () => {
    expect(classifyEditoria({ title: "Natal", isHolidayCalendar: true })).toBe("feriado");
  });

  it("week view starts on Sunday and lasts 7 days", () => {
    const r = viewRange("semana", new Date(2026, 10, 11)); // Wed Nov 11
    expect(toKey(r.start)).toBe("2026-11-08");
    expect(toKey(r.end)).toBe("2026-11-15");
  });

  it("Love's reading decides when there is no explicit tag", () => {
    expect(classifyEditoria({ title: "Visionquest", aiEditoria: "cinema" })).toBe("cinema");
    expect(classifyEditoria({ title: "Nubank House", aiEditoria: "eventos" })).toBe("eventos");
  });

  it("explicit tag beats Love's reading", () => {
    expect(classifyEditoria({ title: "GTA 6", editoriaTag: "cinema", aiEditoria: "games" })).toBe("cinema");
  });

  it("holiday calendar beats Love's reading", () => {
    expect(classifyEditoria({ title: "Carnaval", isHolidayCalendar: true, aiEditoria: "eventos" })).toBe("feriado");
  });

  it("without Love, games and events have keyword fallbacks", () => {
    expect(classifyEditoria({ title: "Lançamento GTA 6" })).toBe("games");
    expect(classifyEditoria({ title: "CCXP 2026" })).toBe("eventos");
  });

  it("same title and notes share one Love analysis (accents and case ignored)", () => {
    expect(insightText("Visionquest Ep. 1", null)).toBe(insightText("VISIONQUEST ep. 1", ""));
  });
});
