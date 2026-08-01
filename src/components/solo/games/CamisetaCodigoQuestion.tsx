"use client";

import { useId } from "react";
import type { GameQuestionProps } from "./types";
import { useCommitAnswer } from "./useCommitAnswer";

type CamisetaItem = {
  id: string;
  pattern: "solid" | "stripes" | "hoops" | "sash" | "band" | "halves";
  colors: string[];
  hint?: string;
  choices: string[];
};

const JERSEY_PATH =
  "M38 16 L52 10 C55 17 65 17 68 10 L82 16 L102 32 L90 48 L84 41 L84 104 Q60 111 36 104 L36 41 L30 48 L18 32 Z";

/** Camiseta dibujada por código: silueta + patrón con los colores del ítem. */
function JerseySvg({
  pattern,
  colors,
}: {
  pattern: CamisetaItem["pattern"];
  colors: string[];
}) {
  const clipId = useId();
  const main = colors[0] ?? "#888888";
  const alt = colors[1] ?? main;

  return (
    <svg viewBox="0 0 120 120" className="h-36 w-36" aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <path d={JERSEY_PATH} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x={0} y={0} width={120} height={120} fill={main} />
        {pattern === "stripes"
          ? [0, 1, 2, 3, 4, 5].map((i) => (
              <rect
                key={i}
                x={12 + i * 18}
                y={0}
                width={9}
                height={120}
                fill={alt}
              />
            ))
          : null}
        {pattern === "hoops"
          ? [0, 1, 2, 3, 4, 5].map((i) => (
              <rect
                key={i}
                x={0}
                y={10 + i * 18}
                width={120}
                height={9}
                fill={alt}
              />
            ))
          : null}
        {pattern === "sash" ? (
          <rect
            x={-30}
            y={50}
            width={200}
            height={20}
            fill={alt}
            transform="rotate(-38 60 60)"
          />
        ) : null}
        {pattern === "band" ? (
          <rect x={0} y={52} width={120} height={22} fill={alt} />
        ) : null}
        {pattern === "halves" ? (
          <rect x={60} y={0} width={60} height={120} fill={alt} />
        ) : null}
        {pattern === "solid" && colors.length > 1 ? (
          <>
            <path d="M18 32 L38 16 L44 24 L30 48 Z" fill={alt} />
            <path d="M102 32 L82 16 L76 24 L90 48 Z" fill={alt} />
          </>
        ) : null}
      </g>
      <path
        d={JERSEY_PATH}
        fill="none"
        stroke="rgba(255,255,255,0.35)"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <path
        d="M52 10 C55 17 65 17 68 10"
        fill="none"
        stroke="rgba(255,255,255,0.35)"
        strokeWidth={2.5}
      />
    </svg>
  );
}

/** Camiseta en Código: reconocer al equipo solo por colores y patrón. */
export function CamisetaCodigoQuestion({
  item,
  submitting,
  onAnswer,
}: GameQuestionProps) {
  const q = item as CamisetaItem;
  const { picked, commit, locked } = useCommitAnswer(onAnswer);
  return (
    <>
      <h2 className="text-lg font-semibold leading-snug text-[var(--hh-text)]">
        ¿De quién es esta camiseta?
      </h2>
      <div className="flex flex-col items-center gap-1 rounded-2xl border border-[var(--hh-line)] bg-[var(--hh-elev)] py-4">
        <JerseySvg pattern={q.pattern} colors={q.colors} />
        {q.hint ? (
          <span className="text-xs text-[var(--hh-muted)]">
            Pista: {q.hint}
          </span>
        ) : null}
      </div>
      <div className="flex flex-col gap-3">
        {q.choices.map((choice, i) => {
          const key = String(i);
          return (
            <button
              key={`${q.id}-${i}`}
              type="button"
              className={picked === key ? "hh-btn-primary" : "hh-btn-secondary"}
              disabled={submitting || locked}
              onClick={() =>
                commit(key, { itemId: q.id, choiceIndex: i })
              }
            >
              {choice}
            </button>
          );
        })}
      </div>
    </>
  );
}
