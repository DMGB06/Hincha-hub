/**
 * Valida catálogo avatar: slots, pares hair front/back, archivos existen.
 * Exit 1 si hay errores.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const catalogDir = join(root, "public", "avatars", "catalog");
const errors = [];

function load(name) {
  return JSON.parse(readFileSync(join(catalogDir, name), "utf8"));
}

function publicPath(urlPath) {
  if (!urlPath.startsWith("/")) {
    errors.push(`Asset no absoluto: ${urlPath}`);
    return null;
  }
  return join(root, "public", urlPath.replace(/^\//, ""));
}

const slots = load("slots.json");
const itemsFile = load("items.json");
const kitsFile = load("kits.json");
const items = itemsFile.items ?? [];

if (slots.viewBox !== "0 0 1024 1024") {
  errors.push(`viewBox inválido: ${slots.viewBox}`);
}

const layerIds = new Set();
const zs = new Set();
for (const layer of slots.layers ?? []) {
  if (layerIds.has(layer.id)) errors.push(`Capa duplicada: ${layer.id}`);
  layerIds.add(layer.id);
  if (zs.has(layer.z)) errors.push(`z duplicado: ${layer.z}`);
  zs.add(layer.z);
}

const core = [
  "shadow_ground",
  "hair_back",
  "body_skin",
  "socks",
  "shoes",
  "shorts",
  "jersey",
  "face_base",
  "eyes",
  "brows",
  "mouth",
  "hair_front",
  "ball",
];
for (const id of core) {
  if (!layerIds.has(id)) errors.push(`Falta capa core: ${id}`);
}

const ids = new Set();
for (const item of items) {
  if (!item.id || !item.slot || !item.assets) {
    errors.push(`Ítem incompleto: ${JSON.stringify(item)}`);
    continue;
  }
  if (ids.has(item.id)) errors.push(`id duplicado: ${item.id}`);
  ids.add(item.id);

  if (item.enabled === false) continue;

  for (const [part, src] of Object.entries(item.assets)) {
    const disk = publicPath(src);
    if (disk && !existsSync(disk)) {
      errors.push(`[${item.id}] falta archivo ${part}: ${src}`);
    }
  }

  if (item.slot === "hair") {
    if (!item.assets.hair_back || !item.assets.hair_front) {
      errors.push(`[${item.id}] hair requiere hair_back + hair_front`);
    }
  }

  if (item.licensed === true && !["crest", "sponsor"].includes(item.slot)) {
    // crest/sponsor slots not used yet; flag unexpected license
  }
}

const hairCount = items.filter((i) => i.slot === "hair" && i.enabled).length;
const ballCount = items.filter((i) => i.slot === "ball" && i.enabled).length;
const hatCount = items.filter((i) => i.slot === "hat" && i.enabled).length;
const glassesCount = items.filter(
  (i) => i.slot === "glasses" && i.enabled,
).length;

if (hairCount < 10) errors.push(`Se esperaban ≥10 pelos, hay ${hairCount}`);
if (ballCount < 5) errors.push(`Se esperaban ≥5 balones, hay ${ballCount}`);
if (hatCount < 1) errors.push("Falta al menos 1 gorra");
if (glassesCount < 1) errors.push("Falta al menos 1 lentes");

if (!(kitsFile.kits?.length >= 6)) {
  errors.push(`Se esperaban ≥6 kits, hay ${kitsFile.kits?.length ?? 0}`);
}

// Legal: no filenames that look like real clubs (heuristic light)
const banned = /(fifa|realmadrid|barcelona|manchester|boca|river|chelsea)/i;
for (const item of items) {
  if (banned.test(item.id)) {
    errors.push(`Posible marca real en id: ${item.id}`);
  }
  for (const src of Object.values(item.assets)) {
    if (banned.test(src)) errors.push(`Posible marca real en path: ${src}`);
  }
}

if (errors.length) {
  console.error("validate-avatar-catalog FAILED:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}

console.log(
  `validate-avatar-catalog OK (${items.length} items, ${kitsFile.kits.length} kits)`,
);
