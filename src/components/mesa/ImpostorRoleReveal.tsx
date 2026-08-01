"use client";

type Props = {
  role: "impostor" | "crew";
  word?: string;
  category?: string | null;
  visible: boolean;
};

export function ImpostorRoleReveal({ role, word, category, visible }: Props) {
  if (!visible) return null;
  const isImpostor = role === "impostor";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-6">
      <div className="w-full max-w-sm rounded-2xl bg-[var(--hh-surface)] px-6 py-8 text-center">
        <p className="text-sm text-[var(--hh-muted)]">Tu rol</p>
        <h2 className="hh-font-display mt-2 text-4xl">
          {isImpostor ? "IMPOSTOR" : "INFORMADO"}
        </h2>
        {isImpostor ? (
          <p className="mt-4 text-sm text-[var(--hh-muted)]">
            {category
              ? `No conocés la palabra, pero sabés la categoría: ${category}. Escuchá las pistas y fingí.`
              : "No conocés la palabra y no hay pista. Escuchá las pistas de los demás y fingí."}
          </p>
        ) : (
          <>
            <p className="mt-4 text-sm text-[var(--hh-muted)]">Palabra secreta</p>
            <p className="hh-font-display mt-1 text-2xl text-[var(--hh-warm)]">
              {word}
            </p>
            <p className="mt-3 text-sm text-[var(--hh-muted)]">
              Dale pistas claras sin revelarla del todo.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
