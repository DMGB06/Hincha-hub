/**
 * Genera assets AV3 (pelos extras, jerseys, balones, accesorios).
 * Idempotente: sobrescribe SVGs generados.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(process.cwd(), "public", "avatars");
const w = (rel, s) => {
  const full = join(root, rel);
  mkdirSync(join(full, ".."), { recursive: true });
  writeFileSync(full, `${String(s).trim()}\n`);
};

// --- hair 04–10 ---
const hairs = {
  "04": {
    // side sweep
    back: `<path data-tint="hairFill" d="M380 255 C390 160 470 125 512 125 C560 125 640 165 645 260 L625 335 C570 300 530 292 512 292 C490 292 440 305 390 335 Z" fill="#1A1A1A"/>`,
    front: `<path data-tint="hairFill" d="M400 215 C460 155 540 150 620 215 L595 260 C550 230 520 225 512 225 C500 225 460 235 420 260 Z" fill="#1A1A1A"/><path data-tint="hairFill" d="M520 175 L610 230 L560 245 Z" fill="#1A1A1A"/>`,
  },
  "05": {
    // bowl
    back: `<ellipse data-tint="hairFill" cx="512" cy="240" rx="130" ry="110" fill="#1A1A1A"/>`,
    front: `<path data-tint="hairFill" d="M390 250 C410 200 460 175 512 175 C564 175 614 200 634 250 L610 270 C570 230 530 220 512 220 C494 220 454 230 414 270 Z" fill="#1A1A1A"/>`,
  },
  "06": {
    // afro big
    back: `<circle data-tint="hairFill" cx="512" cy="230" r="145" fill="#1A1A1A"/>`,
    front: `<circle data-tint="hairFill" cx="512" cy="210" r="95" fill="#1A1A1A"/><path data-tint="hairFill" d="M410 250 C460 220 560 220 614 250 L590 275 C550 250 470 250 434 275 Z" fill="#1A1A1A"/>`,
  },
  "07": {
    // mohawk-ish
    back: `<path data-tint="hairFill" d="M470 300 L490 140 L534 140 L554 300 Z" fill="#1A1A1A"/><path data-tint="hairFill" d="M400 270 C420 200 480 180 512 180 C544 180 604 200 624 270 L600 320 C560 290 530 285 512 285 C494 285 464 290 424 320 Z" fill="#1A1A1A"/>`,
    front: `<path data-tint="hairFill" d="M492 160 L512 110 L532 160 L525 230 L500 230 Z" fill="#1A1A1A"/><path data-tint="hairFill" d="M430 220 C470 195 550 195 594 220 L575 250 C545 230 480 230 449 250 Z" fill="#1A1A1A"/>`,
  },
  "08": {
    // long sides
    back: `<path data-tint="hairFill" d="M370 220 C390 140 460 115 512 115 C564 115 634 140 654 220 L640 400 C600 360 560 340 512 340 C464 340 424 360 384 400 Z" fill="#1A1A1A"/>`,
    front: `<path data-tint="hairFill" d="M405 210 C450 165 570 165 619 210 L600 255 C560 225 520 220 512 220 C504 220 464 225 424 255 Z" fill="#1A1A1A"/>`,
  },
  "09": {
    // balding fringe
    back: `<path data-tint="hairFill" d="M400 300 C410 240 460 220 512 220 C564 220 614 240 624 300 L600 340 C560 310 530 305 512 305 C494 305 464 310 424 340 Z" fill="#1A1A1A"/>`,
    front: `<path data-tint="hairFill" d="M420 250 C470 235 550 235 604 250 L585 275 C550 260 470 260 439 275 Z" fill="#1A1A1A"/>`,
  },
  "10": {
    // wavy top
    back: `<path data-tint="hairFill" d="M385 250 C400 160 470 125 512 125 C554 125 624 160 639 250 L620 330 C575 300 535 292 512 292 C489 292 449 300 404 330 Z" fill="#1A1A1A"/>`,
    front: `<path data-tint="hairFill" d="M410 205 Q460 150 512 170 Q564 150 614 205 L590 250 Q540 210 512 215 Q484 210 434 250 Z" fill="#1A1A1A"/>`,
  },
};

for (const [nn, parts] of Object.entries(hairs)) {
  w(
    `hair/hair_${nn}/back.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">${parts.back}</svg>`,
  );
  w(
    `hair/hair_${nn}/front.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">${parts.front}</svg>`,
  );
}

w(
  "eyes/eye_04.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <rect x="446" y="262" width="44" height="32" rx="10" fill="#FFFFFF" stroke="#111" stroke-width="6"/>
  <rect x="534" y="262" width="44" height="32" rx="10" fill="#FFFFFF" stroke="#111" stroke-width="6"/>
  <circle cx="468" cy="278" r="8" fill="#111"/>
  <circle cx="556" cy="278" r="8" fill="#111"/>
</svg>`,
);

w(
  "kits/jersey_tank.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <path data-tint="primary" d="M430 400 C455 430 480 440 512 440 C544 440 569 430 594 400 L610 430 L600 620 L424 620 L414 430 Z" fill="#00B4D8"/>
  <path data-tint="trim" d="M448 405 C470 425 492 432 512 432 C532 432 554 425 576 405 L560 435 C540 448 525 452 512 452 C499 452 484 448 464 435 Z" fill="#023E8A"/>
  <rect data-tint="secondary" x="478" y="500" width="68" height="14" rx="3" fill="#FFF"/>
</svg>`,
);

w(
  "kits/jersey_long.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <path data-tint="primary" d="M422 395 L360 450 L340 620 L400 630 L422 500 L422 640 L602 640 L602 500 L624 630 L684 620 L664 450 L602 395 C575 420 540 430 512 430 C484 430 449 420 422 395 Z" fill="#00B4D8"/>
  <path data-tint="trim" d="M450 402 C472 420 492 426 512 426 C532 426 552 420 574 402 L558 432 C540 442 525 446 512 446 C499 446 484 442 466 432 Z" fill="#023E8A"/>
  <rect data-tint="secondary" x="470" y="500" width="84" height="16" rx="3" fill="#FFF"/>
</svg>`,
);

w(
  "kits/shorts_stripe.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <path data-tint="secondary" d="M428 615 H596 V725 Q550 742 512 742 Q474 742 428 725 Z" fill="#FFF"/>
  <rect data-tint="primary" x="500" y="615" width="24" height="110" fill="#00B4D8"/>
  <rect data-tint="trim" x="428" y="615" width="168" height="12" fill="#023E8A"/>
</svg>`,
);

w(
  "kits/shoe_03.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <path d="M425 835 H515 L530 875 H415 Z" fill="#FFFFFF" stroke="#111" stroke-width="4"/>
  <path d="M510 835 H600 L610 875 H500 Z" fill="#FFFFFF" stroke="#111" stroke-width="4"/>
  <rect x="440" y="850" width="60" height="8" fill="#00B4D8"/>
  <rect x="525" y="850" width="60" height="8" fill="#00B4D8"/>
</svg>`,
);

function ballAt(name, extra) {
  w(
    `balls/${name}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <g transform="translate(620 640)">
    <circle data-tint="ballSecondary" r="55" fill="#FFFFFF" stroke="#111" stroke-width="6"/>
    ${extra}
  </g>
</svg>`,
  );
}

ballAt(
  "ball_panel",
  `<path data-tint="ballPrimary" d="M-30 -40 L30 -40 L50 0 L30 40 L-30 40 L-50 0 Z" fill="#111" opacity="0.85"/>`,
);
ballAt(
  "ball_star",
  `<path data-tint="ballPrimary" d="M0 -40 L12 -12 L42 -12 L18 8 L28 38 L0 18 L-28 38 L-18 8 L-42 -12 L-12 -12 Z" fill="#111"/>`,
);
ballAt(
  "ball_ring",
  `<circle r="38" fill="none" stroke="#111" stroke-width="10"/><circle data-tint="ballPrimary" r="16" fill="#111"/>`,
);
ballAt(
  "ball_tri",
  `<path data-tint="ballPrimary" d="M0 -42 L40 30 L-40 30 Z" fill="#111"/>`,
);

// accessories
w(
  "accessories/hats/hat_cap.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <path d="M400 230 C420 160 470 140 512 140 C554 140 604 160 624 230 L600 250 C560 210 530 200 512 200 C494 200 464 210 424 250 Z" fill="#1D3557"/>
  <ellipse cx="560" cy="245" rx="90" ry="18" fill="#E63946"/>
</svg>`,
);
w(
  "accessories/hats/hat_beanie.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <path d="M390 250 C400 150 460 120 512 120 C564 120 624 150 634 250 L620 270 C570 230 530 220 512 220 C494 220 454 230 404 270 Z" fill="#264653"/>
  <circle cx="512" cy="125" r="18" fill="#E9C46A"/>
  <rect x="395" y="248" width="234" height="22" rx="8" fill="#2A9D8F"/>
</svg>`,
);

w(
  "accessories/glasses/glasses_round.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <circle cx="468" cy="278" r="32" fill="none" stroke="#111" stroke-width="8"/>
  <circle cx="556" cy="278" r="32" fill="none" stroke="#111" stroke-width="8"/>
  <path d="M500 278 H524" stroke="#111" stroke-width="8"/>
  <path d="M436 270 L410 255" stroke="#111" stroke-width="6"/>
  <path d="M588 270 L614 255" stroke="#111" stroke-width="6"/>
</svg>`,
);
w(
  "accessories/glasses/glasses_square.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <rect x="438" y="255" width="58" height="46" rx="6" fill="none" stroke="#111" stroke-width="8"/>
  <rect x="528" y="255" width="58" height="46" rx="6" fill="none" stroke="#111" stroke-width="8"/>
  <path d="M496 278 H528" stroke="#111" stroke-width="8"/>
</svg>`,
);

w(
  "accessories/headbands/headband_01.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <rect data-tint="primary" x="400" y="200" width="224" height="28" rx="10" fill="#E63946"/>
  <rect x="400" y="210" width="224" height="8" fill="#FFFFFF" opacity="0.5"/>
</svg>`,
);

w(
  "accessories/earrings/earrings_01.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <circle cx="392" cy="320" r="10" fill="#E9C46A" stroke="#111" stroke-width="3"/>
  <circle cx="632" cy="320" r="10" fill="#E9C46A" stroke="#111" stroke-width="3"/>
</svg>`,
);

w(
  "accessories/wrists/wrist_band.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <rect data-tint="primary" x="348" y="580" width="55" height="28" rx="8" fill="#E63946"/>
  <rect data-tint="primary" x="621" y="580" width="55" height="28" rx="8" fill="#E63946"/>
</svg>`,
);
w(
  "accessories/wrists/wrist_tape.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <rect data-tint="primary" x="350" y="575" width="52" height="36" rx="6" fill="#FFFFFF" stroke="#111" stroke-width="3"/>
  <rect data-tint="primary" x="622" y="575" width="52" height="36" rx="6" fill="#FFFFFF" stroke="#111" stroke-width="3"/>
</svg>`,
);

w(
  "accessories/gloves/gloves_gk.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <ellipse cx="374" cy="635" rx="36" ry="40" fill="#F4A261" stroke="#111" stroke-width="4"/>
  <ellipse cx="650" cy="635" rx="36" ry="40" fill="#F4A261" stroke="#111" stroke-width="4"/>
</svg>`,
);

w("crests/.gitkeep", "# Reserved for licensed crests only (D-AV-05)\n");
w("sponsors/.gitkeep", "# Reserved for licensed sponsors only (D-AV-05)\n");

console.log("AV3 assets written");
