import "server-only";
import { loadAvatarCatalogFromDisk } from "@/lib/avatar/loadCatalogDisk";
import type { AvatarCatalog } from "@/domain/avatar";

let cached: AvatarCatalog | null = null;

/** Catálogo avatar desde disco (cached por proceso process). */
export function getServerAvatarCatalog(): AvatarCatalog {
  if (!cached) {
    cached = loadAvatarCatalogFromDisk();
  }
  return cached;
}

/** Solo tests. */
export function resetServerAvatarCatalogCache(): void {
  cached = null;
}
