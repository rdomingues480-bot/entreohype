export type TextPosition = { x: number; y: number };
export type PhotoModel = "foto-full" | "foto-margem" | "foto-cinema" | "foto-legenda" | "foto-offset" | "foto-lateral" | "foto-cantos" | "foto-marcador";
export const PHOTO_MODELS: { id: PhotoModel; label: string; hint: string; title: TextPosition; text: TextPosition }[] = [
  { id: "foto-full", label: "Foto editorial", hint: "Imagem inteira, tipografia discreta", title: { x: 6, y: 68 }, text: { x: 6, y: 83 } },
  { id: "foto-margem", label: "Galeria", hint: "Respiro branco e assinatura de cor", title: { x: 8, y: 72 }, text: { x: 8, y: 85 } },
  { id: "foto-cinema", label: "Fotograma", hint: "Foto panorâmica, faixas de cinema", title: { x: 7, y: 72 }, text: { x: 7, y: 85 } },
  { id: "foto-legenda", label: "Legenda editorial", hint: "Foto dominante, rodapé branco", title: { x: 6, y: 74 }, text: { x: 6, y: 86 } },
  { id: "foto-offset", label: "Recorte assimétrico", hint: "Foto deslocada, detalhe de cor", title: { x: 6, y: 72 }, text: { x: 6, y: 85 } },
  { id: "foto-lateral", label: "Margem lateral", hint: "Foto ampla e coluna editorial", title: { x: 4, y: 35 }, text: { x: 4, y: 62 } },
  { id: "foto-cantos", label: "Enquadramento", hint: "Imagem inteira e cantos gráficos", title: { x: 7, y: 67 }, text: { x: 7, y: 82 } },
  { id: "foto-marcador", label: "Marca-texto", hint: "Foto inteira, chamada em destaque", title: { x: 6, y: 69 }, text: { x: 6, y: 85 } },
];
export function isPhotoModel(model: string): model is PhotoModel {
  return PHOTO_MODELS.some((item) => item.id === model);
}
// Percent coordinates are independent of preview scaling and export resolution.
export function constrainTextPosition(position: TextPosition, width: number, height: number): TextPosition {
  return { x: Math.max(0, Math.min(100 - width, position.x)), y: Math.max(0, Math.min(100 - height, position.y)) };
}