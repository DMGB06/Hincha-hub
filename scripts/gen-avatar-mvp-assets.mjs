import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(process.cwd(), "public", "avatars");
const w = (rel, s) => writeFileSync(join(root, rel), `${s.trim()}\n`);

for (const dir of [
  "hair/hair_01",
  "hair/hair_02",
  "hair/hair_03",
  "eyes",
  "brows",
  "mouths",
  "kits",
  "balls",
  "base",
]) {
  mkdirSync(join(root, dir), { recursive: true });
}

w(
  "base/body_skin.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <rect data-tint="skin" x="338" y="410" width="72" height="210" rx="34" fill="#C68642"/>
  <rect data-tint="skin" x="614" y="410" width="72" height="210" rx="34" fill="#C68642"/>
  <rect data-tint="skin" x="422" y="390" width="180" height="240" rx="44" fill="#C68642"/>
  <rect data-tint="skin" x="438" y="620" width="64" height="200" rx="30" fill="#C68642"/>
  <rect data-tint="skin" x="522" y="620" width="64" height="200" rx="30" fill="#C68642"/>
  <circle data-tint="skin" cx="374" cy="630" r="28" fill="#C68642"/>
  <circle data-tint="skin" cx="650" cy="630" r="28" fill="#C68642"/>
</svg>`,
);

w(
  "base/face_base.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <circle data-tint="skin" cx="512" cy="278" r="118" fill="#C68642"/>
  <rect data-tint="skin" x="474" y="380" width="76" height="36" rx="14" fill="#C68642"/>
  <ellipse cx="470" cy="310" rx="18" ry="10" fill="#000000" opacity="0.06"/>
  <ellipse cx="554" cy="310" rx="18" ry="10" fill="#000000" opacity="0.06"/>
</svg>`,
);

w(
  "base/shadow.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <ellipse cx="512" cy="948" rx="170" ry="34" fill="#111111" opacity="0.25"/>
</svg>`,
);

w(
  "hair/hair_01/back.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <path data-tint="hairFill" d="M390 250 C390 170 460 130 512 130 C564 130 634 170 634 250 L620 320 C580 300 540 295 512 295 C484 295 444 300 404 320 Z" fill="#1A1A1A"/>
</svg>`,
);
w(
  "hair/hair_01/front.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <path data-tint="hairFill" d="M400 210 C430 175 480 165 512 165 C544 165 594 175 624 210 L600 255 C560 235 530 230 512 230 C494 230 464 235 424 255 Z" fill="#1A1A1A"/>
  <path data-tint="hairFill" d="M430 200 L455 245 L470 205 Z" fill="#1A1A1A"/>
</svg>`,
);

w(
  "hair/hair_02/back.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <path data-tint="hairFill" d="M385 260 C385 175 455 120 512 120 C569 120 639 175 639 260 L625 330 C575 305 535 298 512 298 C489 298 449 305 399 330 Z" fill="#1A1A1A"/>
</svg>`,
);
w(
  "hair/hair_02/front.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <path data-tint="hairFill" d="M410 220 L445 150 L470 215 L512 135 L554 215 L580 145 L614 220 L590 255 C550 235 520 228 512 228 C504 228 474 235 434 255 Z" fill="#1A1A1A"/>
</svg>`,
);

w(
  "hair/hair_03/back.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <circle data-tint="hairFill" cx="430" cy="230" r="70" fill="#1A1A1A"/>
  <circle data-tint="hairFill" cx="512" cy="200" r="78" fill="#1A1A1A"/>
  <circle data-tint="hairFill" cx="594" cy="230" r="70" fill="#1A1A1A"/>
  <circle data-tint="hairFill" cx="460" cy="290" r="55" fill="#1A1A1A"/>
  <circle data-tint="hairFill" cx="564" cy="290" r="55" fill="#1A1A1A"/>
</svg>`,
);
w(
  "hair/hair_03/front.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <circle data-tint="hairFill" cx="455" cy="215" r="42" fill="#1A1A1A"/>
  <circle data-tint="hairFill" cx="512" cy="195" r="48" fill="#1A1A1A"/>
  <circle data-tint="hairFill" cx="570" cy="215" r="42" fill="#1A1A1A"/>
  <path data-tint="hairFill" d="M420 245 C450 225 490 218 512 218 C534 218 574 225 604 245 L585 270 C555 252 530 248 512 248 C494 248 469 252 439 270 Z" fill="#1A1A1A"/>
</svg>`,
);

w(
  "eyes/eye_01.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <circle cx="468" cy="278" r="22" fill="#FFFFFF" stroke="#111111" stroke-width="6"/>
  <circle cx="556" cy="278" r="22" fill="#FFFFFF" stroke="#111111" stroke-width="6"/>
  <circle cx="472" cy="280" r="10" fill="#111111"/>
  <circle cx="560" cy="280" r="10" fill="#111111"/>
  <circle cx="476" cy="276" r="3" fill="#FFFFFF"/>
  <circle cx="564" cy="276" r="3" fill="#FFFFFF"/>
</svg>`,
);
w(
  "eyes/eye_02.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <ellipse cx="468" cy="278" rx="26" ry="18" fill="#FFFFFF" stroke="#111111" stroke-width="6"/>
  <ellipse cx="556" cy="278" rx="26" ry="18" fill="#FFFFFF" stroke="#111111" stroke-width="6"/>
  <circle cx="470" cy="280" r="9" fill="#111111"/>
  <circle cx="558" cy="280" r="9" fill="#111111"/>
</svg>`,
);
w(
  "eyes/eye_03.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <circle cx="468" cy="278" r="28" fill="#FFFFFF" stroke="#111111" stroke-width="7"/>
  <circle cx="556" cy="278" r="28" fill="#FFFFFF" stroke="#111111" stroke-width="7"/>
  <circle cx="470" cy="282" r="14" fill="#1D3557"/>
  <circle cx="558" cy="282" r="14" fill="#1D3557"/>
  <circle cx="474" cy="276" r="5" fill="#FFFFFF"/>
  <circle cx="562" cy="276" r="5" fill="#FFFFFF"/>
</svg>`,
);

w(
  "brows/brow_01.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <path d="M438 248 Q468 238 492 248" stroke="#1A1A1A" stroke-width="10" stroke-linecap="round" fill="none"/>
  <path d="M532 248 Q556 238 586 248" stroke="#1A1A1A" stroke-width="10" stroke-linecap="round" fill="none"/>
</svg>`,
);
w(
  "brows/brow_02.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <path d="M436 252 L492 240" stroke="#1A1A1A" stroke-width="11" stroke-linecap="round"/>
  <path d="M532 240 L588 252" stroke="#1A1A1A" stroke-width="11" stroke-linecap="round"/>
</svg>`,
);

w(
  "mouths/mouth_smile.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <path d="M478 330 Q512 355 546 330" stroke="#111111" stroke-width="8" stroke-linecap="round" fill="none"/>
</svg>`,
);
w(
  "mouths/mouth_neutral.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <path d="M486 338 H538" stroke="#111111" stroke-width="8" stroke-linecap="round"/>
</svg>`,
);

w(
  "kits/jersey_tee.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <path data-tint="primary" d="M422 395 L390 430 L360 520 L400 535 L422 470 L422 620 L602 620 L602 470 L624 535 L664 520 L634 430 L602 395 C580 415 545 425 512 425 C479 425 444 415 422 395 Z" fill="#00B4D8"/>
  <path data-tint="trim" d="M448 402 C470 418 490 424 512 424 C534 424 554 418 576 402 L560 430 C540 440 525 444 512 444 C499 444 484 440 464 430 Z" fill="#023E8A"/>
  <rect data-tint="secondary" x="470" y="480" width="84" height="18" rx="4" fill="#FFFFFF" opacity="0.9"/>
</svg>`,
);

w(
  "kits/shorts_classic.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <path data-tint="secondary" d="M430 610 H594 V720 Q552 735 512 735 Q472 735 430 720 Z" fill="#FFFFFF"/>
  <rect data-tint="trim" x="430" y="610" width="164" height="14" fill="#023E8A"/>
</svg>`,
);

w(
  "kits/socks_long.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <rect data-tint="secondary" x="442" y="720" width="56" height="120" rx="10" fill="#FFFFFF"/>
  <rect data-tint="secondary" x="526" y="720" width="56" height="120" rx="10" fill="#FFFFFF"/>
  <rect data-tint="trim" x="442" y="720" width="56" height="12" fill="#023E8A"/>
  <rect data-tint="trim" x="526" y="720" width="56" height="12" fill="#023E8A"/>
</svg>`,
);

w(
  "kits/shoe_01.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <path d="M430 830 H510 L525 870 H420 Z" fill="#1A1A1A"/>
  <path d="M514 830 H594 L604 870 H500 Z" fill="#1A1A1A"/>
  <rect x="435" y="848" width="70" height="10" rx="3" fill="#F4A261"/>
  <rect x="520" y="848" width="70" height="10" rx="3" fill="#F4A261"/>
</svg>`,
);
w(
  "kits/shoe_02.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <ellipse cx="470" cy="855" rx="48" ry="22" fill="#E63946"/>
  <ellipse cx="554" cy="855" rx="48" ry="22" fill="#E63946"/>
  <rect x="430" y="840" width="80" height="20" rx="8" fill="#1D3557"/>
  <rect x="514" y="840" width="80" height="20" rx="8" fill="#1D3557"/>
</svg>`,
);

w(
  "balls/ball_classic.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <g transform="translate(620 640)">
    <circle data-tint="ballSecondary" r="55" fill="#FFFFFF" stroke="#111111" stroke-width="6"/>
    <path data-tint="ballPrimary" d="M0 -55 L18 -18 L55 0 L18 18 L0 55 L-18 18 L-55 0 L-18 -18 Z" fill="#111111" opacity="0.9"/>
    <circle r="14" fill="none" stroke="#111111" stroke-width="4"/>
  </g>
</svg>`,
);

console.log("AV1 SVG assets written");
