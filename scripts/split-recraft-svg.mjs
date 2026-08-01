/**
 * Prepara public/Hincha.svg (Recraft) para el runtime paper-doll:
 *
 * - base/character.svg → TODOS los paths en su ORDEN ORIGINAL (sin huecos),
 *   con data-tint por zona (piel / pelo 3 tonos / kit / botas / pelota).
 * - balls/*.svg y kits/*.svg → vacíos (la pelota vive dentro del character
 *   para respetar el solapamiento brazo-pelota del arte original; el color
 *   se cambia vía data-tint ballPrimary/ballSecondary).
 *
 * npm run avatar:split-recraft
 */
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  rmSync,
  existsSync,
} from "node:fs";
import { dirname, join } from "node:path";

const ROOT = join(process.cwd(), "public", "avatars");
const SRC = "public/Hincha.svg";

const EMPTY = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none"></svg>\n`;

function w(rel, body) {
  const full = join(ROOT, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, body.endsWith("\n") ? body : `${body}\n`);
}

const raw = readFileSync(SRC, "utf8");
const defs = (raw.match(/<defs[\s\S]*?<\/defs>/gi) || []).join("\n");

/** @type {{ fill: string, raw: string, mx: number, my: number, bb: {x1:number,y1:number,x2:number,y2:number} }[]} */
const paths = [];
const re = /<path\b([^>]*)\/?>/gi;
let m;
while ((m = re.exec(raw))) {
  const attrs = m[1];
  const fill = (attrs.match(/\bfill="([^"]*)"/i) || [])[1] || "none";
  const d = (attrs.match(/\bd="([^"]*)"/i) || [])[1] || "";
  const mv = d.match(/M\s*(-?\d+\.?\d*)\s+(-?\d+\.?\d*)/i);
  const pts = [...d.matchAll(/(-?\d+\.?\d*)[ ,](-?\d+\.?\d*)/g)];
  const xs = pts.map((x) => Number(x[1]));
  const ys = pts.map((x) => Number(x[2]));
  paths.push({
    fill,
    raw: m[0],
    mx: mv ? Number(mv[1]) : 512,
    my: mv ? Number(mv[2]) : 512,
    bb: pts.length
      ? {
          x1: Math.min(...xs),
          y1: Math.min(...ys),
          x2: Math.max(...xs),
          y2: Math.max(...ys),
        }
      : { x1: 512, y1: 512, x2: 512, y2: 512 },
  });
}

/**
 * Pelota: cluster derecho bajo el brazo. Se clasifica por el BBOX COMPLETO
 * del path (no solo su punto inicial): un trazo del short puede empezar
 * dentro de la zona de la pelota pero extenderse fuera (p. ej. el borde del
 * short que asoma bajo la pelota) — ese no es pelota.
 */
const BALL_REGION = { x1: 570, y1: 550, x2: 720, y2: 705 };
const BALL_LIGHT = ["#FEFEFE", "#D4D1D0", "white"];
const BALL_DARK = ["#2F3252", "#040405", "#181727", "#2C293D"];

const insideRegion = (bb) =>
  bb.x1 >= BALL_REGION.x1 &&
  bb.y1 >= BALL_REGION.y1 &&
  bb.x2 <= BALL_REGION.x2 &&
  bb.y2 <= BALL_REGION.y2;

const intersectsRegion = (bb) =>
  bb.x1 < BALL_REGION.x2 &&
  bb.x2 > BALL_REGION.x1 &&
  bb.y1 < BALL_REGION.y2 &&
  bb.y2 > BALL_REGION.y1;

const containedIn = (a, b) =>
  a.x1 >= b.x1 && a.y1 >= b.y1 && a.x2 <= b.x2 && a.y2 <= b.y2;

// Trazos claros que tocan la zona pero se salen de ella = ropa (short/media),
// no pelota. Sus sombras internas tampoco son pelota.
const lightOutside = paths.filter(
  (p) =>
    BALL_LIGHT.includes(p.fill) &&
    intersectsRegion(p.bb) &&
    !insideRegion(p.bb),
);

function isBall(p) {
  const { fill, bb } = p;
  if (!insideRegion(bb)) return false;
  if (BALL_DARK.includes(fill) || fill.startsWith("url(")) return true;
  if (!BALL_LIGHT.includes(fill)) return false;
  // Sombra/detalle dibujado sobre un trazo de ropa → no es pelota
  return !lightOutside.some((o) => containedIn(bb, o.bb));
}

/**
 * data-tint por path. Solo se aplica color en runtime cuando el usuario
 * cambia el valor respecto al default (así el arte original queda intacto).
 */
function tintFor(p, ball) {
  const f = p.fill.toUpperCase();
  if (ball) {
    // Los contornos negros (#040405) quedan fijos; los paneles azul marino
    // son el color primario y los paneles claros el secundario.
    if (["#2F3252", "#181727", "#2C293D"].includes(f)) return "ballPrimary";
    if (["#FEFEFE", "#D4D1D0", "WHITE"].includes(f)) return "ballSecondary";
    return null;
  }
  if (f === "#FB9D86") return "skin";
  // Pelo: 3 tonos coordinados
  if (f === "#996555") return "hairFill";
  if (f === "#683C2F") return "hairShade";
  if (f === "#B17763") return "hairLight";
  // Kit: celeste base + celeste claro; banda de medias = trim
  if (f === "#1AA5C7") return p.my > 780 ? "trim" : "primary";
  if (f === "#3AB7D3") return p.my > 780 ? "trimLight" : "primaryLight";
  // Naranja #EF6040: botas abajo; el resto (sombra de la línea del pelo en la
  // frente, rubor, rodillas, orejas) es sombreado SOBRE LA PIEL → sigue al
  // tono de piel elegido.
  if (f === "#EF6040") {
    return p.my > 850 ? "shoeFill" : "skinShade";
  }
  return null;
}

const body = paths
  .map((p) => {
    const tint = tintFor(p, isBall(p));
    let out = p.raw;
    if (tint && !/\bdata-tint=/i.test(out)) {
      out = out.replace(/\bfill="/i, `data-tint="${tint}" fill="`);
    }
    return `  ${out}`;
  })
  .join("\n");

const character = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
${defs ? `  ${defs}\n` : ""}${body}
</svg>
`;

// Limpiar assets viejos
for (const d of [
  "hair",
  "eyes",
  "brows",
  "mouths",
  "kits",
  "balls",
  "accessories",
  "base",
]) {
  const full = join(ROOT, d);
  if (existsSync(full)) rmSync(full, { recursive: true, force: true });
}

w("base/character.svg", character);
w(
  "base/shadow.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <ellipse cx="512" cy="952" rx="160" ry="26" fill="#1A1A1A" opacity="0.16"/>
</svg>
`,
);

// Capas vacías que el catálogo/ensamblador requieren
const empties = [
  "base/face_base.svg",
  "eyes/eye_01.svg",
  "eyes/eye_02.svg",
  "eyes/eye_03.svg",
  "eyes/eye_04.svg",
  "brows/brow_01.svg",
  "brows/brow_02.svg",
  "mouths/mouth_smile.svg",
  "mouths/mouth_neutral.svg",
  "kits/jersey_tee.svg",
  "kits/jersey_long.svg",
  "kits/jersey_tank.svg",
  "kits/shorts_classic.svg",
  "kits/shorts_stripe.svg",
  "kits/socks_long.svg",
  "kits/shoe_01.svg",
  "kits/shoe_02.svg",
  "kits/shoe_03.svg",
  "balls/ball_classic.svg",
  "balls/ball_panel.svg",
  "balls/ball_star.svg",
  "balls/ball_ring.svg",
  "balls/ball_tri.svg",
  "accessories/hats/hat_cap.svg",
  "accessories/hats/hat_beanie.svg",
  "accessories/glasses/glasses_round.svg",
  "accessories/glasses/glasses_square.svg",
  "accessories/headbands/headband_01.svg",
  "accessories/earrings/earrings_01.svg",
  "accessories/wrists/wrist_band.svg",
  "accessories/wrists/wrist_tape.svg",
  "accessories/gloves/gloves_gk.svg",
];
for (const e of empties) w(e, EMPTY);
for (let i = 1; i <= 10; i++) {
  const nn = String(i).padStart(2, "0");
  w(`hair/hair_${nn}/back.svg`, EMPTY);
  w(`hair/hair_${nn}/front.svg`, EMPTY);
}

mkdirSync(join(ROOT, "_source"), { recursive: true });
writeFileSync(join(ROOT, "_source/hincha-default.svg"), raw);

console.log(
  "split OK — character paths:",
  paths.length,
  "ball paths:",
  paths.filter((p) => isBall(p)).length,
  "bytes:",
  character.length,
);
