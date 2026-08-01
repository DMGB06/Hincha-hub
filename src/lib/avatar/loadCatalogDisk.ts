import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildAvatarCatalog,
  type AvatarCatalog,
  type AvatarCatalogItem,
  type AvatarSlotsCatalog,
} from "@/domain/avatar";

/** Catálogo desde disco (tests / scripts). */
export function loadAvatarCatalogFromDisk(
  cwd = process.cwd(),
): AvatarCatalog {
  const dir = join(cwd, "public", "avatars", "catalog");
  const slots = JSON.parse(
    readFileSync(join(dir, "slots.json"), "utf8"),
  ) as AvatarSlotsCatalog;
  const itemsFile = JSON.parse(
    readFileSync(join(dir, "items.json"), "utf8"),
  ) as { items?: AvatarCatalogItem[] };
  const kitsFile = JSON.parse(
    readFileSync(join(dir, "kits.json"), "utf8"),
  ) as { kits?: AvatarCatalog["kits"] };
  const posesFile = JSON.parse(
    readFileSync(join(dir, "poses.json"), "utf8"),
  ) as { poses?: AvatarCatalog["poses"] };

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
}
