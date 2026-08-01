"use client";

import { useEffect, useRef, useState } from "react";
import type { GameQuestionProps } from "./types";

type GolazoItem = {
  id: string;
  target: number;
  sweetWidth: number;
  cycleMs: number;
};

function barPosition(elapsed: number, cycleMs: number): number {
  const t = ((elapsed % (cycleMs * 2)) + cycleMs * 2) % (cycleMs * 2);
  return t <= cycleMs
    ? (t / cycleMs) * 100
    : 100 - ((t - cycleMs) / cycleMs) * 100;
}

const REVEAL_MS = 900;

/** Golazo Exacto: frená en la zona verde y ves si entró. */
export function GolazoExactoQuestion({
  item,
  submitting,
  onAnswer,
}: GameQuestionProps) {
  const q = item as GolazoItem;
  const startedAt = useRef(Date.now());
  const onAnswerRef = useRef(onAnswer);
  onAnswerRef.current = onAnswer;
  const [pos, setPos] = useState(0);
  const [stopped, setStopped] = useState<number | null>(null);
  const [hit, setHit] = useState<boolean | null>(null);

  useEffect(() => {
    startedAt.current = Date.now();
    setStopped(null);
    setHit(null);
    setPos(0);
    let raf = 0;
    const tick = () => {
      setPos(barPosition(Date.now() - startedAt.current, q.cycleMs));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [q.id, q.cycleMs]);

  function stop() {
    if (stopped !== null || submitting) return;
    const reactionMs = Date.now() - startedAt.current;
    const value = Math.round(barPosition(reactionMs, q.cycleMs));
    const half = q.sweetWidth / 2;
    const inSweet = Math.abs(value - q.target) <= half;
    setStopped(value);
    setHit(inSweet);
    window.setTimeout(() => {
      onAnswerRef.current({ itemId: q.id, value, reactionMs });
    }, REVEAL_MS);
  }

  const shown = stopped ?? pos;
  const sweetLeft = Math.max(0, q.target - q.sweetWidth / 2);

  return (
    <>
      <p className="hh-chip-warm mb-1 w-fit text-xs">
        {hit === null
          ? "Frená en la zona verde"
          : hit
            ? "¡Golazo!"
            : "Afuera"}
      </p>
      <h2 className="text-xl font-semibold leading-snug text-[var(--hh-text)]">
        {hit === null
          ? "Golazo Exacto"
          : hit
            ? "Clavado en el ángulo"
            : "Se fue desviado"}
      </h2>

      {/* Mini arco decorativo + barra de potencia */}
      <div
        className={`rounded-2xl border px-4 py-5 ${
          hit === null
            ? "border-[var(--hh-line)] bg-[var(--hh-elev)]"
            : hit
              ? "border-[rgba(76,175,80,0.55)] bg-[rgba(76,175,80,0.08)]"
              : "border-[rgba(255,80,80,0.45)] bg-[rgba(255,80,80,0.08)]"
        }`}
      >
        <svg viewBox="0 0 200 56" className="mb-4 h-14 w-full" aria-hidden>
          <rect
            x="20"
            y="8"
            width="160"
            height="40"
            fill="rgba(46,125,50,0.2)"
            stroke="rgba(255,255,255,0.2)"
          />
          <path
            d="M20 8 H180 V48"
            fill="none"
            stroke="var(--hh-text)"
            strokeWidth="3"
          />
          <circle
            cx={20 + (shown / 100) * 160}
            cy="28"
            r="7"
            fill={hit === false ? "rgb(255,120,120)" : "var(--hh-warm)"}
          />
        </svg>

        <div className="relative h-4 rounded-full bg-[var(--hh-surface)]">
          <div
            className="absolute top-0 h-full rounded-full bg-[var(--hh-warm)] opacity-70"
            style={{ left: `${sweetLeft}%`, width: `${q.sweetWidth}%` }}
          />
          <div
            className="absolute top-1/2 h-6 w-3 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-[var(--hh-text)]"
            style={{ left: `${shown}%` }}
          />
        </div>
        <p className="mt-3 text-center hh-font-mono text-2xl text-[var(--hh-warm)]">
          {Math.round(shown)}
          {hit === true ? " · GOL" : hit === false ? " · AFUERA" : ""}
        </p>
      </div>

      <button
        type="button"
        className="hh-btn-primary w-full"
        disabled={stopped !== null || submitting}
        onClick={stop}
      >
        {stopped !== null ? (hit ? "¡Golazo!" : "Casi…") : "¡Frenar!"}
      </button>
    </>
  );
}
