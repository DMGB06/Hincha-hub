/**
 * Caché en memoria (por sesión SPA) para datos de página, estilo
 * stale-while-revalidate: al volver a una página se pinta al instante con el
 * último dato conocido y el fetch de fondo lo refresca. Vive en el módulo del
 * cliente, así que un reload completo (F5) arranca limpio.
 *
 * Importante: en SSR devuelve siempre undefined para no filtrar datos de un
 * usuario a otro (el Map del server es compartido entre requests) y para que
 * el HTML del server coincida con el primer render de hidratación.
 */
const cache = new Map<string, unknown>();

export function getPageCache<T>(key: string): T | undefined {
  if (typeof window === "undefined") return undefined;
  return cache.get(key) as T | undefined;
}

export function setPageCache<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  cache.set(key, value);
}

/** Sin clave borra todo (p. ej. al iniciar sesión cambia la identidad). */
export function clearPageCache(key?: string): void {
  if (key === undefined) {
    cache.clear();
    return;
  }
  cache.delete(key);
}
