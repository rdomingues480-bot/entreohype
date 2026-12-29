// Pure date helpers for the editorial schedule; no react-native imports so `bun test` can run them.

export type PautaTempo = { diaInteiro: boolean; inicio: string; fim: string };

/** Local YYYY-MM-DD for a Date. */
export function chaveDoDia(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${dia}`;
}

/** Parse YYYY-MM-DD as a local calendar date (no timezone shift). */
export function dataDaChave(chave: string): Date {
  const [a = 1970, m = 1, d = 1] = chave.split("-").map(Number);
  return new Date(a, m - 1, d);
}

export function somarDias(d: Date, n: number): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  r.setDate(r.getDate() + n);
  return r;
}

/** Days a pauta covers. All-day end is exclusive, as Google sends it; a timed pauta counts on its start day. */
export function diasDaPauta(p: PautaTempo): string[] {
  if (!p.diaInteiro) return [chaveDoDia(new Date(p.inicio))];
  const ultimo = p.fim > p.inicio ? p.fim : chaveDoDia(somarDias(dataDaChave(p.inicio), 1));
  const dias: string[] = [];
  for (let d = dataDaChave(p.inicio); chaveDoDia(d) < ultimo && dias.length < 400; d = somarDias(d, 1)) {
    dias.push(chaveDoDia(d));
  }
  return dias;
}

/** Pautas of one day: all-day ones first, then by start time. */
export function pautasDoDia<T extends PautaTempo>(pautas: readonly T[], chave: string): T[] {
  return pautas
    .filter((p) => diasDaPauta(p).includes(chave))
    .sort((a, b) => Number(b.diaInteiro) - Number(a.diaInteiro) || (a.inicio < b.inicio ? -1 : a.inicio > b.inicio ? 1 : 0));
}

/** "agora", "há 12 min", "há 3 h", "há 2 d". */
export function tempoAtras(iso: string, agora: Date): string {
  const min = Math.max(0, Math.floor((agora.getTime() - new Date(iso).getTime()) / 60000));
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  return `há ${Math.floor(h / 24)} d`;
}
