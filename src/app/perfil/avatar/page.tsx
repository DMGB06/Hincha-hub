"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AvatarView,
  type AvatarMotion,
} from "@/components/avatar/AvatarView";
import { SiteFooter } from "@/components/legal/SiteFooter";
import {
  cloneDefaultAvatarLook,
  itemUnlockStatus,
  listItemsForSlot,
  type AvatarCatalog,
  type AvatarLook,
  type UnlockContext,
} from "@/domain/avatar";
import { loadAvatarCatalog } from "@/lib/avatar/loadCatalog";
import { resolveAvatarLook } from "@/lib/avatar/resolveLook";
import { buildAvatarShareText, shareOrCopyText } from "@/lib/avatar/share";
import { api, isClientApiError } from "@/lib/client-api";
import { clearPageCache } from "@/lib/page-cache";

type MeProfile = {
  alias: string;
  avatarLook: AvatarLook | null;
  level: number;
  medals: Array<{ medalKey: string }>;
  streak: { dailyStreak: number };
};

const HAIR_COLORS = [
  { id: "castaño", value: "#996555" },
  { id: "negro", value: "#1A1A1A" },
  { id: "rubio", value: "#C9A227" },
] as const;

const SKIN_TONES = [
  { id: "claro", value: "#FB9D86" },
  { id: "medio", value: "#C68642" },
  { id: "oscuro", value: "#8D5524" },
] as const;

const SHOE_LABELS: Record<string, { label: string; swatch: string }> = {
  shoe_01: { label: "naranjas", swatch: "#EF6040" },
  shoe_02: { label: "azules", swatch: "#1D3557" },
  shoe_03: { label: "verdes", swatch: "#2A9D8F" },
};

const BALL_COLORS = [
  { label: "clásico", p: "#2F3252", s: "#FEFEFE" },
  { label: "rojo", p: "#E63946", s: "#FFFFFF" },
  { label: "agua", p: "#00B4D8", s: "#023E8A" },
  { label: "selva", p: "#2A9D8F", s: "#E9C46A" },
] as const;

function looksEqual(a: AvatarLook, b: AvatarLook): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Fila de selector estilo "elegí tu personaje": ◀ valor ▶ */
function CycleRow({
  label,
  value,
  swatch,
  onPrev,
  onNext,
}: {
  label: string;
  value: string;
  swatch?: string;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--hh-line)] bg-[var(--hh-elev)] px-3 py-2.5">
      <span className="text-xs font-semibold uppercase tracking-wide text-[var(--hh-muted)]">
        {label}
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="hh-btn-secondary"
          style={{ paddingInline: "0.7rem", paddingBlock: "0.35rem" }}
          aria-label={`${label}: anterior`}
          onClick={onPrev}
        >
          ◀
        </button>
        <span className="flex min-w-24 items-center justify-center gap-2 text-sm text-[var(--hh-text)]">
          {swatch ? (
            <span
              aria-hidden
              className="inline-block h-3.5 w-3.5 rounded-full border border-[var(--hh-line)]"
              style={{ backgroundColor: swatch }}
            />
          ) : null}
          {value}
        </span>
        <button
          type="button"
          className="hh-btn-secondary"
          style={{ paddingInline: "0.7rem", paddingBlock: "0.35rem" }}
          aria-label={`${label}: siguiente`}
          onClick={onNext}
        >
          ▶
        </button>
      </div>
    </div>
  );
}

function cycleIndex(length: number, current: number, dir: 1 | -1): number {
  if (length === 0) return 0;
  const base = current < 0 ? 0 : current;
  return (base + dir + length) % length;
}

export default function PerfilAvatarPage() {
  const [catalog, setCatalog] = useState<AvatarCatalog | null>(null);
  const [look, setLook] = useState<AvatarLook>(() => cloneDefaultAvatarLook());
  const [savedLook, setSavedLook] = useState<AvatarLook | null>(null);
  const [auth, setAuth] = useState<"loading" | "guest" | "ready">("loading");
  const [alias, setAlias] = useState<string | null>(null);
  const [unlockCtx, setUnlockCtx] = useState<UnlockContext>({
    level: 1,
    medalKeys: [],
    dailyStreak: 0,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [previewMotion, setPreviewMotion] = useState<AvatarMotion>("idle");

  function triggerCelebrate() {
    setPreviewMotion("celebrate");
  }

  const dirty = useMemo(() => {
    if (!savedLook) return true;
    return !looksEqual(look, savedLook);
  }, [look, savedLook]);

  const load = useCallback(async () => {
    setError(null);
    setOkMsg(null);
    setAuth("loading");
    try {
      const [cat, me] = await Promise.all([
        loadAvatarCatalog(),
        api<MeProfile>("/api/me").catch((err: unknown) => {
          if (isClientApiError(err) && err.code === "PROFILE_NOT_FOUND") {
            return null;
          }
          throw err;
        }),
      ]);
      setCatalog(cat);
      if (!me) {
        setAuth("guest");
        setLook(cloneDefaultAvatarLook());
        setSavedLook(null);
        setAlias(null);
        setUnlockCtx({ level: 1, medalKeys: [], dailyStreak: 0 });
        return;
      }
      const resolved = resolveAvatarLook(me.avatarLook);
      setLook(resolved);
      setSavedLook(resolved);
      setAlias(me.alias);
      setUnlockCtx({
        level: me.level,
        medalKeys: me.medals.map((m) => m.medalKey),
        dailyStreak: me.streak.dailyStreak,
      });
      setAuth("ready");
    } catch (err) {
      setAuth("guest");
      setError(
        err instanceof Error ? err.message : "No se pudo cargar el avatar.",
      );
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    if (auth !== "ready") return;
    setBusy(true);
    setError(null);
    setOkMsg(null);
    try {
      const updated = await api<{ avatarLook: AvatarLook | null }>("/api/me", {
        method: "PATCH",
        body: JSON.stringify({ avatarLook: look }),
      });
      const resolved = resolveAvatarLook(updated.avatarLook);
      setLook(resolved);
      setSavedLook(resolved);
      // El perfil cacheado quedó con el look viejo; que /perfil refetchee.
      clearPageCache("perfil:me");
      setOkMsg("Hincha guardado.");
      triggerCelebrate();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo guardar el hincha.",
      );
    } finally {
      setBusy(false);
    }
  }

  const shoes = useMemo(() => {
    if (!catalog) return [];
    return listItemsForSlot(catalog, "shoes").filter(
      (item) => itemUnlockStatus(item, unlockCtx).unlocked,
    );
  }, [catalog, unlockCtx]);
  const kits = catalog?.kits ?? [];

  // Índices actuales de cada selector
  const hairIdx = HAIR_COLORS.findIndex(
    (c) => c.value === look.hair.color.toUpperCase(),
  );
  const skinIdx = SKIN_TONES.findIndex(
    (c) => c.value === look.skin.tone.toUpperCase(),
  );
  const kitIdx = kits.findIndex(
    (k) => k.primary.toUpperCase() === look.kit.primary.toUpperCase(),
  );
  const shoeIdx = shoes.findIndex((s) => s.id === look.kit.shoesId);
  const ballIdx = BALL_COLORS.findIndex(
    (b) => b.p === look.ball.primary.toUpperCase(),
  );

  function cycleHair(dir: 1 | -1) {
    const next = HAIR_COLORS[cycleIndex(HAIR_COLORS.length, hairIdx, dir)];
    setLook((prev) => ({ ...prev, hair: { ...prev.hair, color: next.value } }));
  }

  function cycleSkin(dir: 1 | -1) {
    const next = SKIN_TONES[cycleIndex(SKIN_TONES.length, skinIdx, dir)];
    setLook((prev) => ({ ...prev, skin: { tone: next.value } }));
  }

  function cycleKit(dir: 1 | -1) {
    if (kits.length === 0) return;
    const next = kits[cycleIndex(kits.length, kitIdx, dir)];
    if (!next) return;
    setLook((prev) => ({
      ...prev,
      kit: {
        ...prev.kit,
        primary: next.primary,
        secondary: next.secondary,
        trim: next.trim,
      },
    }));
  }

  function cycleShoes(dir: 1 | -1) {
    if (shoes.length === 0) return;
    const next = shoes[cycleIndex(shoes.length, shoeIdx, dir)];
    if (!next) return;
    setLook((prev) => ({
      ...prev,
      kit: { ...prev.kit, shoesId: next.id },
    }));
  }

  function cycleBall(dir: 1 | -1) {
    const next = BALL_COLORS[cycleIndex(BALL_COLORS.length, ballIdx, dir)];
    setLook((prev) => ({
      ...prev,
      ball: { ...prev.ball, primary: next.p, secondary: next.s },
    }));
  }

  const shoeMeta = SHOE_LABELS[look.kit.shoesId];

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-8 pt-8 md:max-w-4xl">
      <div className="mb-8 flex items-center justify-between gap-3">
        <Link
          href="/perfil"
          className="text-sm text-[var(--hh-muted)] hover:text-[var(--hh-text)]"
        >
          ← Perfil
        </Link>
        <span className="hh-font-display text-sm tracking-wide text-[var(--hh-muted)]">
          HINCHA HUB
        </span>
      </div>

      <div className="hh-animate-in flex flex-1 flex-col gap-5">
        <div>
          <h1 className="hh-font-display text-3xl tracking-wide text-[var(--hh-text)]">
            Editar hincha
          </h1>
          <p className="mt-2 text-sm text-[var(--hh-muted)]">
            {alias
              ? `Personalizá el look de ${alias}. Kits genéricos — sin escudos oficiales.`
              : "Probá el hincha. Para guardarlo, activá una cuenta."}
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 md:items-start">
          {/* Hincha a la izquierda */}
          <div className="flex justify-center rounded-xl border border-[var(--hh-line)] bg-[var(--hh-elev)] py-6 md:sticky md:top-8">
            <AvatarView
              look={look}
              catalog={catalog ?? undefined}
              size={300}
              label="Preview del hincha"
              motion={previewMotion}
              onCelebrateEnd={() => setPreviewMotion("idle")}
            />
          </div>

          {/* Selectores a la derecha */}
          <div className="flex flex-col gap-3">
            {auth === "guest" ? (
              <div className="space-y-3 rounded-xl border border-[var(--hh-line)] p-4">
                <p className="text-sm text-[var(--hh-muted)]">
                  Activá un perfil local para guardar tu hincha en este
                  dispositivo.
                </p>
                <Link href="/perfil/activar" className="hh-btn-primary">
                  Crear cuenta
                </Link>
                <Link href="/perfil/entrar" className="hh-btn-secondary">
                  Ya tengo cuenta
                </Link>
              </div>
            ) : null}

            <section className="flex flex-col gap-2.5" aria-live="polite">
              <CycleRow
                label="Pelo"
                value={hairIdx >= 0 ? HAIR_COLORS[hairIdx].id : "custom"}
                swatch={look.hair.color}
                onPrev={() => cycleHair(-1)}
                onNext={() => cycleHair(1)}
              />
              <CycleRow
                label="Piel"
                value={skinIdx >= 0 ? SKIN_TONES[skinIdx].id : "custom"}
                swatch={look.skin.tone}
                onPrev={() => cycleSkin(-1)}
                onNext={() => cycleSkin(1)}
              />
              <CycleRow
                label="Kit"
                value={kitIdx >= 0 ? (kits[kitIdx]?.label ?? "custom") : "custom"}
                swatch={look.kit.primary}
                onPrev={() => cycleKit(-1)}
                onNext={() => cycleKit(1)}
              />
              <CycleRow
                label="Zapatos"
                value={shoeMeta?.label ?? look.kit.shoesId}
                swatch={shoeMeta?.swatch}
                onPrev={() => cycleShoes(-1)}
                onNext={() => cycleShoes(1)}
              />
              <CycleRow
                label="Balón"
                value={ballIdx >= 0 ? BALL_COLORS[ballIdx].label : "custom"}
                swatch={look.ball.primary}
                onPrev={() => cycleBall(-1)}
                onNext={() => cycleBall(1)}
              />
            </section>

            {error ? (
              <p className="text-sm text-[var(--hh-danger)]" role="alert">
                {error}
              </p>
            ) : null}
            {okMsg ? (
              <p className="text-sm text-[var(--hh-warm)]" role="status">
                {okMsg}
              </p>
            ) : null}

            {auth === "ready" ? (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  className="hh-btn-primary"
                  disabled={busy || !dirty}
                  onClick={() => void save()}
                >
                  {busy ? "Guardando…" : dirty ? "Guardar hincha" : "Guardado"}
                </button>
                <button
                  type="button"
                  className="hh-btn-secondary"
                  disabled={busy}
                  onClick={() => {
                    void (async () => {
                      try {
                        const text = buildAvatarShareText({
                          alias: alias ?? "hincha",
                          look,
                        });
                        const mode = await shareOrCopyText(text);
                        setOkMsg(
                          mode === "shared"
                            ? "Compartido."
                            : "Texto copiado al portapapeles.",
                        );
                        setError(null);
                        triggerCelebrate();
                      } catch (err) {
                        setError(
                          err instanceof Error
                            ? err.message
                            : "No se pudo compartir.",
                        );
                      }
                    })();
                  }}
                >
                  Compartir hincha
                </button>
                <button
                  type="button"
                  className="hh-btn-secondary"
                  disabled={busy || previewMotion === "celebrate"}
                  onClick={() => triggerCelebrate()}
                >
                  Festejar
                </button>
                <button
                  type="button"
                  className="hh-btn-secondary"
                  disabled={busy || !savedLook || !dirty}
                  onClick={() => {
                    if (savedLook) setLook(structuredClone(savedLook));
                    setOkMsg(null);
                    setError(null);
                  }}
                >
                  Descartar cambios
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-10">
        <SiteFooter />
      </div>
    </main>
  );
}
