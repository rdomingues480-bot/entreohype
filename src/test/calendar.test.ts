import { describe, expect, it } from "vitest";
import { classifyEditoria, eventDayKeys, viewRange, toKey } from "@/lib/calendar";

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
});
