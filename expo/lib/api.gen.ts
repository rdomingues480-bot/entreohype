// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface ListNoticiasInput {
  offset?: number;
  editoria?: string;
}
export interface ListNoticiasOutput {
  noticias: {
    id: string;
    url: string;
    titulo: string;
    resumo: string | null;
    imagem: string | null;
    publicadaEm: string;
    fonte: string;
    editoria: string;
  }[];
  proximoOffset: number | null;
}
export function listNoticias(input: ListNoticiasInput = {}): Promise<ListNoticiasOutput> {
  return api.get<ListNoticiasOutput>(`/api/public/noticias` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListPautasInput {
  de: string;
  ate: string;
}
export interface ListPautasOutput {
  pautas: {
    id: string;
    titulo: string;
    agenda: string;
    local: string | null;
    diaInteiro: boolean;
    inicio: string;
    fim: string;
    editoria: string;
    contexto: string | null;
  }[];
  erro: string | null;
}
export function listPautas(input: ListPautasInput): Promise<ListPautasOutput> {
  return api.get<ListPautasOutput>(`/api/public/pautas` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}
