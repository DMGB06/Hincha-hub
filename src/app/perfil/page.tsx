"use client";

import Link from "next/link";
import {
  type FormEvent,
  useCallback,
  useLayoutEffect,
  useState,
} from "react";
import { AvatarView } from "@/components/avatar/AvatarView";
import { SiteFooter } from "@/components/legal/SiteFooter";
import { SkeletonLines } from "@/components/ui/SkeletonLines";
import type { AvatarLook } from "@/domain/avatar";
import { validateProfileAlias } from "@/domain/profile/alias";
import type { MedalKey, SubmissionMode } from "@/domain/profile/progression";
import { resolveAvatarLook } from "@/lib/avatar/resolveLook";
import { api, isClientApiError } from "@/lib/client-api";
import {
  clearPageCache,
  getPageCache,
  setPageCache,
} from "@/lib/page-cache";
import {
  formatDuration,
  gameLabel,
  medalLabel,
  xpProgress,
} from "@/lib/profile-ui";

type HistoryItem = {
  answerId: string;
  mode: SubmissionMode;
  gameSlug: string;
  challengeDate: string | null;
  score: number;
  durationMs: number;
  correct: number;
  total: number;
  submittedAt: string;
};

type ProfileDetails = {
  id: string;
  alias: string;
  avatarKey: string | null;
  avatarLook: AvatarLook | null;
  xp: number;
  level: number;
  medals: Array<{ medalKey: MedalKey; earnedAt: string }>;
  streak: { dailyStreak: number; lastDailyDate: string | null };
  history?: HistoryItem[];
};

type LoadState =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "error"; message: string }
  | { status: "ready"; profile: ProfileDetails; history: HistoryItem[] };

const CACHE_KEY = "perfil:me";

export default function PerfilPage() {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [aliasDraft, setAliasDraft] = useState("");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionOk, setActionOk] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteTyped, setDeleteTyped] = useState("");

  const load = useCallback(async (silent = false) => {
    if (!silent) {
      setState({ status: "loading" });
      setActionError(null);
      setActionOk(null);
      setConfirmDelete(false);
      setDeleteTyped("");
    }
    try {
      const profile = await api<ProfileDetails>("/api/me?include=history");
      setPageCache(CACHE_KEY, profile);
      setAliasDraft(profile.alias);
      setState({
        status: "ready",
        profile,
        history: profile.history ?? [],
      });
    } catch (err) {
      if (isClientApiError(err) && err.code === "PROFILE_NOT_FOUND") {
        clearPageCache(CACHE_KEY);
        setState({ status: "missing" });
        return;
      }
      if (!silent) {
        setState({
          status: "error",
          message:
            err instanceof Error ? err.message : "No se pudo cargar el perfil.",
        });
      }
    }
  }, []);

  // useLayoutEffect: con caché el perfil aparece antes del primer paint
  // (sin "Cargando perfil…"); el fetch de fondo lo refresca en silencio.
  useLayoutEffect(() => {
    const cached = getPageCache<ProfileDetails>(CACHE_KEY);
    if (cached) {
      setAliasDraft(cached.alias);
      setState({
        status: "ready",
        profile: cached,
        history: cached.history ?? [],
      });
    }
    void load(Boolean(cached));
  }, [load]);

  async function saveAlias(e: FormEvent) {
    e.preventDefault();
    if (state.status !== "ready") return;
    const validated = validateProfileAlias(aliasDraft);
    if (!validated.ok) {
      setActionError(validated.reason);
      return;
    }
    setBusy(true);
    setActionError(null);
    setActionOk(null);
    try {
      const updated = await api<{ alias: string; xp: number; level: number }>(
        "/api/me",
        {
          method: "PATCH",
          body: JSON.stringify({ alias: validated.alias }),
        },
      );
      const nextProfile = {
        ...state.profile,
        alias: updated.alias,
        xp: updated.xp,
        level: updated.level,
      };
      setPageCache(CACHE_KEY, nextProfile);
      setState({
        status: "ready",
        profile: nextProfile,
        history: state.history,
      });
      setAliasDraft(updated.alias);
      setEditing(false);
      setActionOk("Alias actualizado.");
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "No se pudo guardar el alias.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function deleteProfile() {
    if (state.status !== "ready") return;
    if (deleteTyped.trim() !== state.profile.alias) {
      setActionError("Escribí tu alias exacto para confirmar el borrado.");
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      await api("/api/me", { method: "DELETE" });
      clearPageCache();
      setState({ status: "missing" });
      setConfirmDelete(false);
      setDeleteTyped("");
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "No se pudo borrar el perfil.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-8 pt-8 md:max-w-2xl md:px-8">
      <div className="mb-8 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="text-sm text-[var(--hh-muted)] hover:text-[var(--hh-text)]"
        >
          ← Volver
        </Link>
        <span className="hh-font-display text-sm tracking-wide text-[var(--hh-muted)]">
          HINCHA HUB
        </span>
      </div>

      <div className="hh-animate-in flex flex-1 flex-col gap-6">
        <div>
          <h1 className="hh-font-display text-3xl tracking-wide text-[var(--hh-text)]">
            Mi perfil
          </h1>
        </div>

        {state.status === "loading" ? (
          <SkeletonLines lines={4} label="Cargando perfil…" />
        ) : null}

        {state.status === "error" ? (
          <div className="space-y-3" role="alert">
            <p className="text-sm text-[var(--hh-danger)]">{state.message}</p>
            <button type="button" className="hh-btn-secondary" onClick={() => void load()}>
              Reintentar
            </button>
          </div>
        ) : null}

        {state.status === "missing" ? (
          <div className="space-y-4">
            <p className="text-[var(--hh-muted)]">
              Creá una cuenta con usuario y contraseña para publicar scores en
              rankings. Sin correo.
            </p>
            <Link href="/perfil/activar" className="hh-btn-primary">
              Crear cuenta
            </Link>
            <Link href="/perfil/entrar" className="hh-btn-secondary">
              Ya tengo cuenta
            </Link>
            <Link href="/rankings" className="hh-btn-secondary">
              Ver rankings
            </Link>
          </div>
        ) : null}

        {state.status === "ready" ? (
          <>
            <section
              aria-labelledby="profile-avatar"
              className="flex flex-col items-center gap-3 rounded-xl border border-[var(--hh-line)] bg-[var(--hh-elev)] py-4"
            >
              <h2 id="profile-avatar" className="sr-only">
                Avatar
              </h2>
              <AvatarView
                look={resolveAvatarLook(state.profile.avatarLook)}
                size={220}
                label={`Hincha de ${state.profile.alias}`}
              />
              <Link
                href="/perfil/avatar"
                className="text-sm text-[var(--hh-warm)] hover:underline"
              >
                Editar hincha
              </Link>
            </section>

            <section aria-labelledby="profile-alias" className="space-y-3">
              <h2
                id="profile-alias"
                className="hh-font-display text-2xl text-[var(--hh-text)]"
              >
                {state.profile.alias}
              </h2>
              <p className="text-sm text-[var(--hh-muted)]">
                Nivel {state.profile.level} · {state.profile.xp} XP · racha daily{" "}
                {state.profile.streak.dailyStreak}
              </p>
              <div
                className="h-2 overflow-hidden rounded-full bg-[var(--hh-surface)]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={xpProgress(state.profile.xp).current}
                aria-label="Progreso de XP hacia el próximo nivel"
              >
                <div
                  className="h-full rounded-full bg-[var(--hh-warm)]"
                  style={{ width: `${xpProgress(state.profile.xp).pct}%` }}
                />
              </div>
              <p className="text-xs text-[var(--hh-muted)]">
                {xpProgress(state.profile.xp).current}/100 XP al siguiente nivel
              </p>
            </section>

            <section aria-labelledby="medals-heading" className="space-y-2">
              <h2
                id="medals-heading"
                className="text-sm font-semibold text-[var(--hh-text)]"
              >
                Medallas
              </h2>
              {state.profile.medals.length === 0 ? (
                <p className="text-sm text-[var(--hh-muted)]">
                  Todavía no hay medallas. Publicá un score para empezar.
                </p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {state.profile.medals.map((m) => (
                    <li key={m.medalKey} className="hh-chip-warm">
                      {medalLabel(m.medalKey)}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="history-heading" className="space-y-3">
              <h2
                id="history-heading"
                className="text-sm font-semibold text-[var(--hh-text)]"
              >
                Historial reciente
              </h2>
              {state.history.length === 0 ? (
                <p className="text-sm text-[var(--hh-muted)]">
                  Sin partidas todavía. Jugá Solo para verlas acá.
                </p>
              ) : (
                <ul className="space-y-2">
                  {state.history.map((item) => (
                    <li
                      key={item.answerId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[var(--hh-line)] bg-[var(--hh-bg-elev)] px-3 py-3 text-sm"
                    >
                      <span>
                        <span className="block font-medium text-[var(--hh-text)]">
                          {gameLabel(item.gameSlug)}
                        </span>
                        <span className="text-[var(--hh-muted)]">
                          {item.mode === "daily" ? "Daily" : "Practice"} ·{" "}
                          {formatDuration(item.durationMs)}
                        </span>
                      </span>
                      <span className="hh-font-display text-[var(--hh-warm)]">
                        {item.score}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="edit-heading" className="space-y-3">
              <h2
                id="edit-heading"
                className="text-sm font-semibold text-[var(--hh-text)]"
              >
                Editar alias
              </h2>
              {editing ? (
                <form onSubmit={saveAlias} className="space-y-3">
                  <label className="block text-sm text-[var(--hh-muted)]">
                    Nuevo alias
                    <input
                      value={aliasDraft}
                      onChange={(e) => setAliasDraft(e.target.value)}
                      minLength={3}
                      maxLength={16}
                      required
                      autoComplete="nickname"
                      className="mt-2 w-full rounded-xl border border-[var(--hh-line)] bg-[var(--hh-surface)] px-4 py-3 text-[var(--hh-text)] outline-none focus:border-[var(--hh-warm)]"
                    />
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="hh-btn-primary flex-1"
                      disabled={busy}
                    >
                      {busy ? "Guardando…" : "Guardar"}
                    </button>
                    <button
                      type="button"
                      className="hh-btn-secondary flex-1"
                      disabled={busy}
                      onClick={() => {
                        setEditing(false);
                        setAliasDraft(state.profile.alias);
                        setActionError(null);
                      }}
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  className="hh-btn-secondary"
                  onClick={() => setEditing(true)}
                >
                  Cambiar alias
                </button>
              )}
            </section>

            <section
              aria-labelledby="delete-heading"
              className="space-y-3 border-t border-[var(--hh-line)] pt-6"
            >
              <h2
                id="delete-heading"
                className="text-sm font-semibold text-[var(--hh-danger)]"
              >
                Borrar perfil
              </h2>
              <p className="text-sm text-[var(--hh-muted)]">
                Se anonimiza tu alias en rankings. No hay recuperación.
              </p>
              {!confirmDelete ? (
                <button
                  type="button"
                  className="hh-btn-secondary text-[var(--hh-danger)]"
                  onClick={() => {
                    setConfirmDelete(true);
                    setActionError(null);
                  }}
                >
                  Quiero borrar mi perfil
                </button>
              ) : (
                <div className="space-y-3 rounded-2xl border border-[var(--hh-danger)]/40 bg-[var(--hh-bg-elev)] p-4">
                  <p className="text-sm text-[var(--hh-text)]" role="alert">
                    Esta acción es permanente en este navegador. Escribí{" "}
                    <strong>{state.profile.alias}</strong> para confirmar.
                  </p>
                  <label className="block text-sm text-[var(--hh-muted)]">
                    Confirmación
                    <input
                      value={deleteTyped}
                      onChange={(e) => setDeleteTyped(e.target.value)}
                      autoComplete="off"
                      spellCheck={false}
                      className="mt-2 w-full rounded-xl border border-[var(--hh-line)] bg-[var(--hh-bg)] px-4 py-3 text-[var(--hh-text)] outline-none focus:border-[var(--hh-danger)]"
                    />
                  </label>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      className="hh-btn-primary bg-[var(--hh-danger)] text-white"
                      disabled={busy}
                      onClick={() => void deleteProfile()}
                    >
                      {busy ? "Borrando…" : "Borrar definitivamente"}
                    </button>
                    <button
                      type="button"
                      className="hh-btn-secondary"
                      disabled={busy}
                      onClick={() => {
                        setConfirmDelete(false);
                        setDeleteTyped("");
                        setActionError(null);
                      }}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </section>

            {actionError ? (
              <p role="alert" className="text-sm text-[var(--hh-danger)]">
                {actionError}
              </p>
            ) : null}
            {actionOk ? (
              <p role="status" className="text-sm text-[var(--hh-warm)]">
                {actionOk}
              </p>
            ) : null}

            <Link href="/rankings" className="hh-btn-secondary">
              Ver rankings
            </Link>
          </>
        ) : null}
      </div>

      <SiteFooter />
    </main>
  );
}
