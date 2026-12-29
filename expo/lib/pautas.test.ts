import { expect, test } from "bun:test";

import { diasDaPauta, pautasDoDia, tempoAtras } from "./pautas";

test("pauta de dia inteiro não invade o dia seguinte (fim exclusivo)", () => {
  expect(diasDaPauta({ diaInteiro: true, inicio: "2026-12-29", fim: "2026-12-30" })).toEqual(["2026-12-29"]);
});

test("pauta de vários dias aparece em cada dia", () => {
  expect(diasDaPauta({ diaInteiro: true, inicio: "2026-12-30", fim: "2027-01-02" })).toEqual(["2026-12-30", "2026-12-31", "2027-01-01"]);
});

test("no dia, pautas de dia inteiro vêm antes das com horário, em ordem", () => {
  const tarde = { diaInteiro: false, inicio: new Date(2026, 11, 29, 18).toISOString(), fim: new Date(2026, 11, 29, 19).toISOString(), t: "tarde" };
  const manha = { diaInteiro: false, inicio: new Date(2026, 11, 29, 9).toISOString(), fim: new Date(2026, 11, 29, 10).toISOString(), t: "manha" };
  const dia = { diaInteiro: true, inicio: "2026-12-29", fim: "2026-12-30", t: "dia" };
  const outro = { diaInteiro: true, inicio: "2026-12-30", fim: "2026-12-31", t: "outro" };
  expect(pautasDoDia([tarde, outro, manha, dia], "2026-12-29").map((p) => p.t)).toEqual(["dia", "manha", "tarde"]);
});

test("tempo desde a publicação", () => {
  const agora = new Date("2026-12-29T12:00:00Z");
  expect(tempoAtras("2026-12-29T11:59:40Z", agora)).toBe("agora");
  expect(tempoAtras("2026-12-29T11:15:00Z", agora)).toBe("há 45 min");
  expect(tempoAtras("2026-12-29T09:00:00Z", agora)).toBe("há 3 h");
  expect(tempoAtras("2026-12-27T09:00:00Z", agora)).toBe("há 2 d");
});
