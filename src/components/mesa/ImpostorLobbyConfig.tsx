"use client";

import type { ClueChannel, HintMode } from "@/domain/mesa/impostor-config";

type Props = {
  mode: "classic" | "impostor";
  clueChannel: ClueChannel;
  hintMode: HintMode;
  playerCount: number;
  disabled?: boolean;
  onChange: (next: {
    mode: "classic" | "impostor";
    clueChannel: ClueChannel;
    hintMode: HintMode;
  }) => void;
};

export function ImpostorLobbyConfig({
  mode,
  clueChannel,
  hintMode,
  playerCount,
  disabled,
  onChange,
}: Props) {
  const canImpostor = playerCount >= 3;

  return (
    <div className="mt-6 space-y-3 rounded-xl bg-[var(--hh-surface)] px-4 py-4">
      <p className="text-sm font-medium">Modo de mesa</p>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={disabled}
          className={`rounded-lg px-3 py-2 text-sm ${
            mode === "classic" ? "bg-white text-black" : "bg-black/20"
          }`}
          onClick={() => onChange({ mode: "classic", clueChannel, hintMode })}
        >
          Clásico
        </button>
        <button
          type="button"
          disabled={disabled || !canImpostor}
          className={`rounded-lg px-3 py-2 text-sm ${
            mode === "impostor" ? "bg-white text-black" : "bg-black/20"
          }`}
          onClick={() => onChange({ mode: "impostor", clueChannel, hintMode })}
          title={!canImpostor ? "Necesitás 3 jugadores" : undefined}
        >
          Impostor
        </button>
      </div>
      {!canImpostor && (
        <p className="text-xs text-[var(--hh-muted)]">
          Impostor se habilita con 3 o más jugadores.
        </p>
      )}
      {mode === "impostor" && (
        <>
          <label className="block text-xs text-[var(--hh-muted)]">
            Cómo dan las pistas
            <select
              className="hh-input mt-1 w-full"
              disabled={disabled}
              value={clueChannel}
              onChange={(e) =>
                onChange({
                  mode,
                  clueChannel: e.target.value as ClueChannel,
                  hintMode,
                })
              }
            >
              <option value="spoken">Habladas (en persona)</option>
              <option value="typed">Escritas (en la app)</option>
            </select>
          </label>
          <label className="block text-xs text-[var(--hh-muted)]">
            Ayuda para el Impostor
            <select
              className="hh-input mt-1 w-full"
              disabled={disabled}
              value={hintMode}
              onChange={(e) =>
                onChange({
                  mode,
                  clueChannel,
                  hintMode: e.target.value as HintMode,
                })
              }
            >
              <option value="categoria">Con pista (ve la categoría)</option>
              <option value="sin_pista">Sin pista (más difícil)</option>
            </select>
          </label>
          <p className="text-xs text-[var(--hh-muted)]">
            Todos reciben una palabra secreta excepto el Impostor. El orden de
            turnos se sortea, dan pistas una vuelta, discuten y votan.
          </p>
        </>
      )}
    </div>
  );
}
