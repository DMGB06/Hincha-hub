/** Barajado determinista (Fisher–Yates + xorshift sembrado con FNV-1a). */
export function seededShuffle<T>(values: T[], seed: string): T[] {
  const out = [...values];
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  for (let i = out.length - 1; i > 0; i--) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    const j = (h >>> 0) % (i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

type McqLike = {
  id: string;
  choices: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
};

/**
 * Mezcla las opciones de un ítem MCQ y re-mapea correctIndex.
 * Evita que se note un patrón si el contenido carga la correcta
 * siempre en la misma posición.
 */
export function shuffleMcqItem<T extends McqLike>(item: T, seed: string): T {
  const order = seededShuffle([0, 1, 2, 3], `${seed}:${item.id}`);
  const choices = order.map((i) => item.choices[i]) as [
    string,
    string,
    string,
    string,
  ];
  const correctIndex = order.indexOf(item.correctIndex) as 0 | 1 | 2 | 3;
  return { ...item, choices, correctIndex };
}
