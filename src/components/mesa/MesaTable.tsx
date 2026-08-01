"use client";

import { AvatarThumb } from "@/components/avatar/AvatarThumb";
import type { AvatarLook } from "@/domain/avatar";

export type MesaSeatMember = {
  id: string;
  nick: string;
  ready: boolean;
  connected: boolean;
  totalScore: number;
  isHost: boolean;
  isGhost?: boolean;
  avatarLook?: AvatarLook | null;
};

export type FloatingReaction = {
  id: string;
  memberId: string;
  emoji: string;
};

type Props = {
  members: MesaSeatMember[];
  maxPlayers: number;
  myId: string;
  /** Reacciones recientes: flotan desde la silla del que reaccionó. */
  reactions?: FloatingReaction[];
  /** Mostrar puntos acumulados (modo clásico). */
  showScore?: boolean;
};

/** Posición de la silla i sobre una elipse, empezando arriba y en sentido horario. */
function seatPosition(index: number, total: number) {
  const angle = -Math.PI / 2 + (index / total) * Math.PI * 2;
  return {
    x: 50 + 42 * Math.cos(angle),
    y: 50 + 38 * Math.sin(angle),
  };
}

function EmptyChair() {
  return (
    <div className="flex flex-col items-center opacity-60">
      <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-dashed border-[var(--hh-line)] bg-[rgba(255,255,255,0.03)] md:h-14 md:w-14">
        <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden>
          <path
            d="M7 4h10v7H7z M6 11h12v3H6z M7.5 14v6 M16.5 14v6"
            fill="none"
            stroke="var(--hh-muted)"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <span className="mt-1 text-[10px] uppercase tracking-wide text-[var(--hh-muted)]">
        Libre
      </span>
    </div>
  );
}

/**
 * La mesa del lobby: paño ovalado al centro y sillas alrededor.
 * Las sillas se redistribuyen solas cuando cambia `maxPlayers` y cada
 * jugador nuevo aparece con una animación de "sentarse".
 */
export function MesaTable({
  members,
  maxPlayers,
  myId,
  reactions = [],
  showScore = false,
}: Props) {
  const seats = Array.from(
    { length: maxPlayers },
    (_, i) => members[i] ?? null,
  );

  return (
    <div
      className="relative mx-auto aspect-[5/4] w-full max-w-sm select-none md:max-w-lg"
      role="group"
      aria-label={`Mesa con ${members.length} de ${maxPlayers} lugares ocupados`}
    >
      {/* Tablero estilo mesa de juego: madera con canto, riel acolchado y paño */}
      <div className="absolute left-1/2 top-1/2 h-[46%] w-[58%] -translate-x-1/2 -translate-y-1/2">
        <svg
          viewBox="0 0 200 120"
          className="h-full w-full"
          preserveAspectRatio="none"
          aria-hidden
        >
          <defs>
            <linearGradient id="hh-mesa-wood" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#96662f" />
              <stop offset="45%" stopColor="#6f4722" />
              <stop offset="100%" stopColor="#4a2d14" />
            </linearGradient>
            <linearGradient id="hh-mesa-rail" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#33383f" />
              <stop offset="100%" stopColor="#1b1e23" />
            </linearGradient>
            <radialGradient id="hh-mesa-felt" cx="50%" cy="40%" r="70%">
              <stop offset="0%" stopColor="#3d9257" />
              <stop offset="55%" stopColor="#2a7443" />
              <stop offset="100%" stopColor="#1a5230" />
            </radialGradient>
          </defs>

          {/* Sombra en el piso */}
          <ellipse cx="100" cy="112" rx="80" ry="7" fill="rgba(0,0,0,0.45)" />
          {/* Canto inferior (grosor de la madera) */}
          <ellipse cx="100" cy="63" rx="95" ry="51" fill="#331f0e" />
          {/* Tapa de madera */}
          <ellipse cx="100" cy="56" rx="95" ry="51" fill="url(#hh-mesa-wood)" />
          {/* Brillo del barniz */}
          <ellipse
            cx="100"
            cy="52"
            rx="90"
            ry="46"
            fill="none"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="1.4"
          />
          {/* Riel acolchado */}
          <ellipse cx="100" cy="56" rx="83" ry="42" fill="url(#hh-mesa-rail)" />
          <ellipse
            cx="100"
            cy="54"
            rx="80"
            ry="39"
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1.2"
          />
          {/* Paño verde */}
          <ellipse cx="100" cy="56" rx="73" ry="34" fill="url(#hh-mesa-felt)" />
          <ellipse
            cx="100"
            cy="56"
            rx="73"
            ry="34"
            fill="none"
            stroke="rgba(0,0,0,0.35)"
            strokeWidth="2"
          />
          {/* Línea de marca del paño */}
          <ellipse
            cx="100"
            cy="56"
            rx="58"
            ry="24"
            fill="none"
            stroke="rgba(245,230,163,0.3)"
            strokeWidth="1.3"
            strokeDasharray="6 5"
          />
          {/* Luz suave sobre el paño */}
          <ellipse
            cx="100"
            cy="44"
            rx="46"
            ry="12"
            fill="rgba(255,255,255,0.05)"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center pb-[6%]">
          <span className="hh-font-display text-xl tracking-widest text-[rgba(245,230,163,0.92)] md:text-2xl">
            {members.length}/{maxPlayers}
          </span>
          <span className="text-[9px] uppercase tracking-[0.3em] text-[rgba(255,255,255,0.5)] md:text-[10px]">
            en la mesa
          </span>
        </div>
      </div>

      {seats.map((m, i) => {
        const pos = seatPosition(i, maxPlayers);
        return (
          <div
            key={m ? m.id : `empty-${i}`}
            className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
          >
            {m ? (
              <div className="hh-anim-seat-pop flex flex-col items-center">
                <div
                  className={`relative rounded-full border-2 p-0.5 ${
                    m.ready
                      ? "border-[var(--hh-warm)]"
                      : "border-[var(--hh-line)]"
                  } bg-[var(--hh-surface)] ${
                    !m.connected || m.isGhost ? "opacity-50" : ""
                  }`}
                >
                  <AvatarThumb
                    look={m.avatarLook}
                    size={48}
                    label={`Avatar de ${m.nick}`}
                    className="overflow-hidden rounded-full bg-[var(--hh-elev)]"
                  />
                  {m.isHost && (
                    <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-[var(--hh-warm)] px-1.5 text-[8px] font-bold uppercase tracking-wide text-black">
                      Host
                    </span>
                  )}
                  {reactions
                    .filter((r) => r.memberId === m.id)
                    .map((r) => (
                      <span
                        key={r.id}
                        className="hh-anim-react-float pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 text-xl"
                        aria-hidden
                      >
                        {r.emoji}
                      </span>
                    ))}
                </div>
                <span
                  className={`mt-1 max-w-[76px] truncate text-[11px] font-medium ${
                    m.id === myId
                      ? "text-[var(--hh-warm)]"
                      : "text-[var(--hh-text)]"
                  }`}
                >
                  {m.nick}
                </span>
                <span className="text-[9px] text-[var(--hh-muted)]">
                  {m.isGhost
                    ? "fantasma"
                    : !m.connected
                      ? "offline"
                      : m.ready
                        ? "listo"
                        : "…"}
                  {showScore ? ` · ${m.totalScore} pts` : ""}
                </span>
              </div>
            ) : (
              <EmptyChair />
            )}
          </div>
        );
      })}
    </div>
  );
}
