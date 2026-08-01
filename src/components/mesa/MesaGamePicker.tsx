"use client";

import type { ReactNode } from "react";
import { GamePreview } from "@/components/solo/GamePreview";
import type { MesaGameSlug } from "@/domain/mesa/phases";
import type { PartyKind } from "@/domain/mesa/party";

const MESA_GAMES: Array<{ slug: MesaGameSlug; name: string }> = [
  { slug: "trivia_speed", name: "Trivia Speed" },
  { slug: "either_or", name: "Este o Aquel" },
  { slug: "club_dna", name: "Club DNA" },
];

// Misma paleta y encuadre que GamePreview (catálogo Solo) para que las
// cartas fiesta no desentonen con el resto del catálogo.
const WARM = "var(--hh-warm)";
const TEXT = "var(--hh-text)";
const MUTED = "var(--hh-muted)";
const SURFACE = "var(--hh-surface)";
const LINE = "rgba(255,255,255,0.14)";

function PartyFrame({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 120 76"
      className="h-full w-full"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** Duelo Relámpago: dos cartas rivales, el rayo al medio y la mesa apostando. */
function DueloPreview() {
  return (
    <PartyFrame>
      <g transform="rotate(-8 32 38)">
        <rect x={16} y={14} rx={7} width={32} height={44} fill={SURFACE} stroke={LINE} />
        <circle cx={32} cy={29} r={6.5} fill={MUTED} />
        <rect x={23} y={42} rx={2} width={18} height={4} fill={MUTED} opacity={0.6} />
      </g>
      <g transform="rotate(8 88 38)">
        <rect x={72} y={14} rx={7} width={32} height={44} fill={SURFACE} stroke={LINE} />
        <circle cx={88} cy={29} r={6.5} fill={MUTED} />
        <rect x={79} y={42} rx={2} width={18} height={4} fill={MUTED} opacity={0.6} />
      </g>
      <path
        d="M66 6 L46 40 h11 l-5 26 22 -36 h-11 z"
        fill={WARM}
        stroke="rgba(0,0,0,0.35)"
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
      <circle cx={44} cy={70} r={3} fill={MUTED} opacity={0.5} />
      <circle cx={60} cy={70} r={3} fill={WARM} />
      <circle cx={76} cy={70} r={3} fill={MUTED} opacity={0.5} />
    </PartyFrame>
  );
}

/** Torre de Presión: bloques que se tambalean y bloque caliente en juego. */
function TorrePreview() {
  return (
    <PartyFrame>
      <ellipse cx={60} cy={68} rx={32} ry={4.5} fill={SURFACE} stroke={LINE} />
      <g transform="rotate(6 60 66)">
        <rect x={42} y={54} rx={3} width={36} height={11} fill={SURFACE} stroke={LINE} />
        <rect x={46} y={42} rx={3} width={36} height={11} fill={SURFACE} stroke={LINE} />
        <rect x={40} y={30} rx={3} width={36} height={11} fill={SURFACE} stroke={LINE} />
        <rect x={47} y={18} rx={3} width={36} height={11} fill={WARM} />
        <rect x={43} y={6} rx={3} width={36} height={11} fill={SURFACE} stroke={LINE} />
      </g>
      <path
        d="M96 14 q7 6 3 16 M100 34 q5 6 2 13"
        stroke={MUTED}
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
        opacity={0.7}
      />
      <text x={22} y={28} fontSize={20} fontWeight={800} fill={WARM}>
        !
      </text>
    </PartyFrame>
  );
}

/** Hinchada vs Hinchada: banderines enfrentados, tribunas y marcador. */
function HinchadaPreview() {
  return (
    <PartyFrame>
      <rect x={16} y={8} rx={1.2} width={2.5} height={36} fill={MUTED} />
      <path d="M20 10 L52 17.5 L20 25 Z" fill={WARM} />
      <rect x={101.5} y={8} rx={1.2} width={2.5} height={36} fill={MUTED} />
      <path d="M100 10 L68 17.5 L100 25 Z" fill={SURFACE} stroke={LINE} />
      <text x={60} y={22} textAnchor="middle" fontSize={10} fontWeight={800} fill={TEXT}>
        VS
      </text>
      <circle cx={26} cy={50} r={3} fill={WARM} opacity={0.9} />
      <circle cx={36} cy={45} r={3} fill={WARM} opacity={0.6} />
      <circle cx={46} cy={50} r={3} fill={WARM} opacity={0.75} />
      <circle cx={74} cy={50} r={3} fill={MUTED} opacity={0.75} />
      <circle cx={84} cy={45} r={3} fill={MUTED} opacity={0.6} />
      <circle cx={94} cy={50} r={3} fill={MUTED} opacity={0.9} />
      <rect x={28} y={60} rx={3.5} width={28} height={11} fill={WARM} />
      <text x={42} y={68.5} textAnchor="middle" fontSize={8} fontWeight={800} fill="#111">
        2
      </text>
      <rect x={64} y={60} rx={3.5} width={28} height={11} fill={SURFACE} stroke={LINE} />
      <text x={78} y={68.5} textAnchor="middle" fontSize={8} fontWeight={800} fill={MUTED}>
        1
      </text>
    </PartyFrame>
  );
}

/** Festejo Relámpago: actor festejando bajo el foco y opciones para votar. */
function FestejoPreview() {
  return (
    <PartyFrame>
      <path d="M50 0 L70 0 L90 54 L30 54 Z" fill={WARM} opacity={0.1} />
      <circle cx={60} cy={20} r={7.5} fill={WARM} />
      <path d="M48 52 a12 10 0 0 1 24 0 z" fill={WARM} opacity={0.9} />
      <path
        d="M50 40 L40 28 M70 40 L80 28"
        stroke={WARM}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <circle cx={35} cy={16} r={2} fill={MUTED} opacity={0.7} />
      <circle cx={86} cy={14} r={2} fill={MUTED} opacity={0.7} />
      <circle cx={60} cy={5} r={1.8} fill={MUTED} opacity={0.5} />
      <rect x={16} y={61} rx={4} width={26} height={10} fill={SURFACE} stroke={LINE} />
      <rect x={47} y={61} rx={4} width={26} height={10} fill={WARM} />
      <text x={60} y={69} textAnchor="middle" fontSize={8} fontWeight={800} fill="#111">
        ?
      </text>
      <rect x={78} y={61} rx={4} width={26} height={10} fill={SURFACE} stroke={LINE} />
    </PartyFrame>
  );
}

const PARTY_GAMES: Array<{
  kind: PartyKind;
  name: string;
  preview: ReactNode;
}> = [
  { kind: "duelo", name: "Duelo Relámpago", preview: <DueloPreview /> },
  { kind: "torre", name: "Torre de Presión", preview: <TorrePreview /> },
  { kind: "hinchada", name: "Hinchada vs Hinchada", preview: <HinchadaPreview /> },
  { kind: "festejo", name: "Festejo Relámpago", preview: <FestejoPreview /> },
];

function GameCard({
  name,
  preview,
  onClick,
}: {
  name: string;
  preview: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group overflow-hidden rounded-2xl border border-[var(--hh-line)] bg-[var(--hh-bg-elev)] text-left transition hover:-translate-y-0.5 hover:border-[var(--hh-warm)]"
    >
      <span className="block h-24 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.05),transparent_65%)] p-3 md:h-28">
        {preview}
      </span>
      <span className="block border-t border-[var(--hh-line)] bg-[var(--hh-surface)] px-3 py-2.5 text-center">
        <span className="hh-font-display block text-sm tracking-[0.2em] text-[var(--hh-text)] transition group-hover:text-[var(--hh-warm)]">
          EMPEZAR
        </span>
        <span className="mt-0.5 block truncate text-xs text-[var(--hh-muted)]">
          {name}
        </span>
      </span>
    </button>
  );
}

/** Cartas de juego del lobby clásico, con el mismo estilo del catálogo Solo. */
export function MesaGamePicker({
  onStart,
  onStartParty,
}: {
  onStart: (slug: MesaGameSlug) => void;
  onStartParty?: (kind: PartyKind) => void;
}) {
  return (
    <div className="mt-8">
      {onStartParty && (
        <>
          <p className="mb-3 text-sm text-[var(--hh-muted)]">
            Modo fiesta · toda la mesa juega a la vez
          </p>
          <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
            {PARTY_GAMES.map((g) => (
              <GameCard
                key={g.kind}
                name={g.name}
                preview={g.preview}
                onClick={() => onStartParty(g.kind)}
              />
            ))}
          </div>
        </>
      )}
      <p className="mb-3 text-sm text-[var(--hh-muted)]">Elegí juego e iniciá</p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
        {MESA_GAMES.map((g) => (
          <GameCard
            key={g.slug}
            name={g.name}
            preview={<GamePreview slug={g.slug} />}
            onClick={() => onStart(g.slug)}
          />
        ))}
      </div>
    </div>
  );
}
