"use client";

import { useEffect, useRef, useState } from "react";
import type { GameQuestionProps } from "./types";

type PenalItem = { id: string; windowMs: number; correctZone: number };

type Phase = "ready" | "live" | "reveal";

const ZONE_LABELS = [
  "Arriba izquierda",
  "Arriba centro",
  "Arriba derecha",
  "Abajo izquierda",
  "Abajo centro",
  "Abajo derecha",
] as const;

/** Centros de zona en el viewBox del arco (para pelota / guante). */
const ZONE_CENTER: Array<{ x: number; y: number }> = [
  { x: 52, y: 42 },
  { x: 100, y: 42 },
  { x: 148, y: 42 },
  { x: 52, y: 88 },
  { x: 100, y: 88 },
  { x: 148, y: 88 },
];

const REVEAL_MS = 1400;
const READY_MS = 700;

function GoalScene({
  phase,
  diveZone,
  ballZone,
  saved,
  live,
  onDive,
}: {
  phase: Phase;
  diveZone: number | null;
  ballZone: number | null;
  saved: boolean | null;
  live: boolean;
  onDive: (zone: number) => void;
}) {
  const ball =
    ballZone != null
      ? ZONE_CENTER[ballZone]
      : { x: 100, y: 148 };
  const glove = diveZone != null ? ZONE_CENTER[diveZone] : null;

  return (
    <svg
      viewBox="0 0 200 168"
      className="h-auto w-full max-w-md"
      role="img"
      aria-label="Arco de penal"
    >
      {/* Césped / área */}
      <defs>
        <linearGradient id="apen-grass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(46,125,50,0.35)" />
          <stop offset="100%" stopColor="rgba(46,125,50,0.15)" />
        </linearGradient>
        <linearGradient id="apen-net" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(255,255,255,0.12)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.04)" />
        </linearGradient>
      </defs>
      <rect x="0" y="118" width="200" height="50" fill="url(#apen-grass)" />
      <line
        x1="30"
        y1="118"
        x2="170"
        y2="118"
        stroke="rgba(255,255,255,0.25)"
        strokeWidth="1.5"
      />

      {/* Red */}
      <rect x="28" y="18" width="144" height="100" fill="url(#apen-net)" />
      {Array.from({ length: 7 }, (_, i) => (
        <line
          key={`v${i}`}
          x1={28 + i * 24}
          y1="18"
          x2={28 + i * 24}
          y2="118"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="1"
        />
      ))}
      {Array.from({ length: 5 }, (_, i) => (
        <line
          key={`h${i}`}
          x1="28"
          y1={18 + i * 25}
          x2="172"
          y2={18 + i * 25}
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="1"
        />
      ))}

      {/* Traversaño y postes */}
      <path
        d="M24 18 H176 V118"
        fill="none"
        stroke="var(--hh-text)"
        strokeWidth="5"
        strokeLinecap="square"
      />
      <path
        d="M24 18 H176"
        fill="none"
        stroke="var(--hh-warm)"
        strokeWidth="2.5"
        opacity="0.7"
      />

      {/* 6 zonas clickeables */}
      {[0, 1, 2, 3, 4, 5].map((z) => {
        const col = z % 3;
        const row = z < 3 ? 0 : 1;
        const x = 28 + col * 48;
        const y = 18 + row * 50;
        const isDive = diveZone === z;
        const isBall = ballZone === z && phase === "reveal";
        return (
          <g key={z}>
            <rect
              x={x + 1}
              y={y + 1}
              width="46"
              height="48"
              rx="4"
              fill={
                isDive
                  ? saved
                    ? "rgba(76,175,80,0.45)"
                    : "rgba(255,80,80,0.35)"
                  : isBall
                    ? "rgba(255,255,255,0.12)"
                    : "transparent"
              }
              stroke={
                live
                  ? "rgba(255,255,255,0.2)"
                  : isDive || isBall
                    ? "var(--hh-warm)"
                    : "transparent"
              }
              strokeWidth="1.5"
              className={live ? "cursor-pointer" : undefined}
              style={{ transition: "fill 200ms ease" }}
              onClick={() => live && onDive(z)}
              role={live ? "button" : undefined}
              aria-label={ZONE_LABELS[z]}
            />
          </g>
        );
      })}

      {/* Guante / arquero en la zona elegida */}
      {glove ? (
        <g>
          <ellipse
            cx={glove.x}
            cy={glove.y}
            rx="15"
            ry="12"
            fill="var(--hh-warm)"
          />
          <rect
            x={glove.x - 4}
            y={glove.y + 6}
            width="8"
            height="10"
            rx="2"
            fill="var(--hh-warm)"
          />
        </g>
      ) : null}

      {/* Pelota: en el punto o volando a la zona */}
      <circle
        cx={ball.x}
        cy={ball.y}
        r="8"
        fill="var(--hh-text)"
        className={phase === "reveal" ? "hh-anim-penal-ball" : undefined}
      />
      <path
        d={`M${ball.x - 4} ${ball.y - 4} l8 8 M${ball.x + 4} ${ball.y - 4} l-8 8`}
        stroke="rgba(0,0,0,0.35)"
        strokeWidth="1.2"
      />

      {/* Punto penal */}
      {phase !== "reveal" ? (
        <circle cx="100" cy="148" r="2.5" fill="rgba(255,255,255,0.5)" />
      ) : null}
    </svg>
  );
}

/** Atajá el Penal: arco real, tirate a una zona, ves si la tapaste. */
export function AtajaPenalQuestion({
  item,
  submitting,
  onAnswer,
}: GameQuestionProps) {
  const q = item as PenalItem;
  const startedAt = useRef(0);
  const answered = useRef(false);
  const onAnswerRef = useRef(onAnswer);
  onAnswerRef.current = onAnswer;

  const [phase, setPhase] = useState<Phase>("ready");
  const [remaining, setRemaining] = useState(q.windowMs);
  const [diveZone, setDiveZone] = useState<number | null>(null);
  const [ballZone, setBallZone] = useState<number | null>(null);
  const [saved, setSaved] = useState<boolean | null>(null);

  useEffect(() => {
    answered.current = false;
    setPhase("ready");
    setDiveZone(null);
    setBallZone(null);
    setSaved(null);
    setRemaining(q.windowMs);

    const readyTimer = window.setTimeout(() => {
      startedAt.current = Date.now();
      setPhase("live");
    }, READY_MS);

    return () => window.clearTimeout(readyTimer);
  }, [q.id, q.windowMs]);

  useEffect(() => {
    if (phase !== "live") return;
    const id = window.setInterval(() => {
      const left = q.windowMs - (Date.now() - startedAt.current);
      setRemaining(Math.max(0, left));
      if (left <= 0 && !answered.current) {
        answered.current = true;
        setDiveZone(null);
        setBallZone(q.correctZone);
        setSaved(false);
        setPhase("reveal");
        window.setTimeout(() => {
          onAnswerRef.current({
            itemId: q.id,
            zone: 0,
            reactionMs: q.windowMs + 1000,
          });
        }, REVEAL_MS);
      }
    }, 40);
    return () => window.clearInterval(id);
  }, [phase, q.id, q.windowMs, q.correctZone]);

  function dive(zone: number) {
    if (phase !== "live" || submitting || answered.current) return;
    answered.current = true;
    const reactionMs = Date.now() - startedAt.current;
    const ok = zone === q.correctZone && reactionMs <= q.windowMs + 500;
    setDiveZone(zone);
    setBallZone(q.correctZone);
    setSaved(ok);
    setPhase("reveal");
    window.setTimeout(() => {
      onAnswerRef.current({
        itemId: q.id,
        zone,
        reactionMs,
      });
    }, REVEAL_MS);
  }

  const pct = Math.max(0, remaining / q.windowMs);

  return (
    <>
      <p className="hh-chip-warm mb-1 w-fit text-xs">
        {phase === "ready"
          ? "Preparados…"
          : phase === "live"
            ? "¡Tirate!"
            : saved
              ? "¡Atajada!"
              : "Gol"}
      </p>
      <h2 className="text-xl font-semibold leading-snug text-[var(--hh-text)]">
        {phase === "ready"
          ? "El cobrador arranca…"
          : phase === "live"
            ? "Tocá la zona del arco"
            : saved
              ? "¡La tapaste!"
              : diveZone == null
                ? "Se te fue el tiempo"
                : "Te la picaron"}
      </h2>

      {phase === "live" ? (
        <div className="h-2 overflow-hidden rounded-full bg-[var(--hh-surface)]">
          <div
            className="h-full bg-[var(--hh-warm)]"
            style={{ width: `${pct * 100}%`, transition: "width 40ms linear" }}
          />
        </div>
      ) : (
        <div className="h-2" />
      )}

      <div
        className={`relative overflow-hidden rounded-2xl border p-2 ${
          phase === "reveal"
            ? saved
              ? "border-[rgba(76,175,80,0.55)] bg-[rgba(76,175,80,0.08)]"
              : "border-[rgba(255,80,80,0.45)] bg-[rgba(255,80,80,0.08)]"
            : "border-[var(--hh-line)] bg-[var(--hh-elev)]"
        }`}
      >
        <GoalScene
          phase={phase}
          diveZone={diveZone}
          ballZone={ballZone}
          saved={saved}
          live={phase === "live"}
          onDive={dive}
        />
        {phase === "reveal" ? (
          <p
            className={`pointer-events-none absolute inset-x-0 top-3 text-center hh-font-display text-2xl tracking-wide ${
              saved ? "text-[rgb(120,220,130)]" : "text-[rgb(255,120,120)]"
            }`}
          >
            {saved ? "¡ATAJADA!" : "GOL"}
          </p>
        ) : null}
      </div>

      {phase === "live" ? (
        <p className="text-center text-xs text-[var(--hh-muted)]">
          Tocá dónde te tirás dentro del arco
        </p>
      ) : null}
    </>
  );
}
