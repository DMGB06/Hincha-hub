import {
  buildAvatarCatalog,
  type AvatarCatalog,
  type AvatarCatalogItem,
  type AvatarSlotsCatalog,
} from "@/domain/avatar";

type ItemsFile = { items?: AvatarCatalogItem[] };
type KitsFile = {
  kits?: AvatarCatalog["kits"];
};
type PosesFile = {
  poses?: AvatarCatalog["poses"];
};

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "force-cache" });
  if (!res.ok) {
    throw new Error(`No se pudo cargar ${url} (${res.status}).`);
  }
  return (await res.json()) as T;
}

// Un solo fetch+build por sesión aunque haya muchos AvatarView montados
// (lobby de mesa, rankings, etc.). Los fallos no se memorizan.
const catalogCache = new Map<string, Promise<AvatarCatalog>>();

/** Carga el catálogo desde `/public/avatars/catalog/*` (browser o Node fetch). */
export function loadAvatarCatalog(baseUrl = ""): Promise<AvatarCatalog> {
  const prefix = baseUrl.replace(/\/$/, "");
  const cached = catalogCache.get(prefix);
  if (cached) return cached;

  const promise = (async () => {
    const [slots, itemsFile, kitsFile, posesFile] = await Promise.all([
      fetchJson<AvatarSlotsCatalog>(`${prefix}/avatars/catalog/slots.json`),
      fetchJson<ItemsFile>(`${prefix}/avatars/catalog/items.json`),
      fetchJson<KitsFile>(`${prefix}/avatars/catalog/kits.json`),
      fetchJson<PosesFile>(`${prefix}/avatars/catalog/poses.json`),
    ]);

    const built = buildAvatarCatalog({
      slots,
      items: itemsFile.items ?? [],
      kits: kitsFile.kits ?? [],
      poses: posesFile.poses,
    });
    if (!built.ok) {
      throw new Error(built.reason);
    }
    return built.catalog;
  })();

  catalogCache.set(prefix, promise);
  promise.catch(() => catalogCache.delete(prefix));
  return promise;
}
