/**
 * Aplica colores a nodos SVG con `data-tint="key"`.
 * Si el nodo ya tiene fill, lo reemplaza; si no, lo agrega.
 */
export function applyTints(
  svgMarkup: string,
  tints: Record<string, string>,
): string {
  if (!tints || Object.keys(tints).length === 0) return svgMarkup;

  return svgMarkup.replace(
    /data-tint="([A-Za-z]+)"([^>]*?)(\/?)>/g,
    (full, key: string, attrs: string, selfClose: string) => {
      const color = tints[key];
      if (!color) return full;
      let next = attrs;
      if (/\bfill="[^"]*"/.test(next)) {
        next = next.replace(/\bfill="[^"]*"/, `fill="${color}"`);
      } else {
        next = `${next} fill="${color}"`;
      }
      return `data-tint="${key}"${next}${selfClose}>`;
    },
  );
}

/** Quita xml declaration / scripts; deja el SVG listo para inline. */
export function sanitizeSvgMarkup(svgMarkup: string): string {
  return svgMarkup
    .replace(/<\?xml[^>]*>/gi, "")
    .replace(/<!DOCTYPE[^>]*>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .trim();
}
