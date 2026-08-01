/** Normaliza texto libre (acentos, mayúsculas, espacios) para comparar respuestas. */
export function normalizeAnswer(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}
