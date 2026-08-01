"use client";

import { type FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { validateProfileAlias } from "@/domain/profile/alias";
import {
  evaluatePassword,
  PASSWORD_POLICY_SUMMARY,
  validatePassword,
} from "@/domain/profile/password";
import { PasswordField } from "@/components/profile/PasswordField";
import { api, isClientApiError } from "@/lib/client-api";
import { clearPageCache } from "@/lib/page-cache";

type Props = {
  onSuccessHref?: string;
};

type AliasStatus =
  | { state: "idle" }
  | { state: "checking" }
  | { state: "invalid"; message: string }
  | { state: "available"; alias: string }
  | { state: "taken"; alias: string }
  | { state: "error"; message: string };

export function ActivateProfileForm({ onSuccessHref = "/perfil" }: Props) {
  const router = useRouter();
  const [alias, setAlias] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [acceptLegal, setAcceptLegal] = useState(false);
  const [ageOk, setAgeOk] = useState(false);
  const [aliasStatus, setAliasStatus] = useState<AliasStatus>({
    state: "idle",
  });
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const passwordRules = evaluatePassword(password);
  const passwordReady = passwordRules.every((rule) => rule.ok);
  const confirmOk = confirm.length > 0 && password === confirm;

  useEffect(() => {
    const trimmed = alias.trim();
    if (!trimmed) {
      setAliasStatus({ state: "idle" });
      return;
    }
    const validated = validateProfileAlias(trimmed);
    if (!validated.ok) {
      setAliasStatus({ state: "invalid", message: validated.reason });
      return;
    }

    let cancelled = false;
    setAliasStatus({ state: "checking" });
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const result = await api<{ alias: string; available: boolean }>(
            `/api/profile/alias?alias=${encodeURIComponent(validated.alias)}`,
          );
          if (cancelled) return;
          setAliasStatus(
            result.available
              ? { state: "available", alias: result.alias }
              : { state: "taken", alias: result.alias },
          );
        } catch (err) {
          if (cancelled) return;
          setAliasStatus({
            state: "error",
            message: isClientApiError(err)
              ? err.message
              : "No se pudo verificar el usuario.",
          });
        }
      })();
    }, 400);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [alias]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    const validatedAlias = validateProfileAlias(alias);
    if (!validatedAlias.ok) {
      setFieldError(validatedAlias.reason);
      return;
    }
    if (aliasStatus.state === "taken") {
      setFieldError("Ese usuario ya está en uso. Probá otro.");
      return;
    }
    if (aliasStatus.state === "checking") {
      setFieldError("Esperá a que termine de verificar el usuario.");
      return;
    }
    const validatedPassword = validatePassword(password);
    if (!validatedPassword.ok) {
      setFieldError(validatedPassword.reason);
      return;
    }
    if (password !== confirm) {
      setFieldError("Las contraseñas no coinciden.");
      return;
    }
    if (!ageOk || !acceptLegal) {
      setFieldError(
        "Debés confirmar la edad y aceptar Privacidad y Términos.",
      );
      return;
    }
    setFieldError(null);
    setSubmitting(true);
    try {
      await api("/api/profile", {
        method: "POST",
        body: JSON.stringify({
          alias: validatedAlias.alias,
          password: validatedPassword.password,
          acceptLegal: true,
          ageConfirmed: true,
        }),
      });
      // Cambió la identidad: los datos cacheados de páginas ya no valen.
      clearPageCache();
      router.replace(onSuccessHref);
    } catch (err) {
      setSubmitError(
        isClientApiError(err)
          ? err.message
          : err instanceof Error
            ? err.message
            : "No se pudo crear la cuenta.",
      );
      setSubmitting(false);
    }
  }

  const aliasHint =
    aliasStatus.state === "checking"
      ? "Verificando disponibilidad…"
      : aliasStatus.state === "available"
        ? `“${aliasStatus.alias}” está disponible`
        : aliasStatus.state === "taken"
          ? `“${aliasStatus.alias}” ya está en uso`
          : aliasStatus.state === "invalid"
            ? aliasStatus.message
            : aliasStatus.state === "error"
              ? aliasStatus.message
              : "Debe ser único (3–16 caracteres).";

  const aliasHintClass =
    aliasStatus.state === "available"
      ? "text-emerald-400"
      : aliasStatus.state === "taken" ||
          aliasStatus.state === "invalid" ||
          aliasStatus.state === "error"
        ? "text-[var(--hh-danger)]"
        : "text-[var(--hh-muted)]";

  const canSubmit =
    !submitting &&
    aliasStatus.state === "available" &&
    passwordReady &&
    confirmOk &&
    ageOk &&
    acceptLegal;

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <label className="block text-sm text-[var(--hh-muted)]">
        Usuario (3–16 caracteres)
        <input
          value={alias}
          onChange={(e) => {
            setAlias(e.target.value);
            setFieldError(null);
          }}
          minLength={3}
          maxLength={16}
          required
          autoComplete="username"
          spellCheck={false}
          aria-invalid={
            aliasStatus.state === "taken" || aliasStatus.state === "invalid"
              ? true
              : undefined
          }
          aria-describedby="alias-status"
          className="mt-2 w-full rounded-xl border border-[var(--hh-line)] bg-[var(--hh-surface)] px-4 py-3 text-[var(--hh-text)] outline-none focus:border-[var(--hh-warm)]"
          placeholder="Hincha12"
        />
      </label>
      <p id="alias-status" className={`-mt-3 text-xs ${aliasHintClass}`} role="status">
        {aliasHint}
      </p>

      <PasswordField
        id="register-password"
        label="Contraseña"
        value={password}
        onChange={(value) => {
          setPassword(value);
          setFieldError(null);
        }}
        minLength={8}
        maxLength={72}
        required
        autoComplete="new-password"
      />

      <PasswordField
        id="register-confirm"
        label="Confirmar contraseña"
        value={confirm}
        onChange={(value) => {
          setConfirm(value);
          setFieldError(null);
        }}
        minLength={8}
        maxLength={72}
        required
        autoComplete="new-password"
      />

      <ul className="space-y-1.5 text-xs" aria-label="Requisitos de contraseña">
        {passwordRules.map((rule) => (
          <li
            key={rule.id}
            className={
              rule.ok ? "text-emerald-400" : "text-[var(--hh-muted)]"
            }
          >
            <span aria-hidden>{rule.ok ? "✓" : "○"} </span>
            {rule.label}
          </li>
        ))}
        <li
          className={
            confirmOk ? "text-emerald-400" : "text-[var(--hh-muted)]"
          }
        >
          <span aria-hidden>{confirmOk ? "✓" : "○"} </span>
          Las contraseñas coinciden
        </li>
      </ul>

      <p className="text-xs text-[var(--hh-muted)]">
        {PASSWORD_POLICY_SUMMARY} Sin correo: si olvidás la contraseña, no hay
        forma de recuperarla.
      </p>

      <label className="flex cursor-pointer items-start gap-3 text-sm text-[var(--hh-muted)]">
        <input
          type="checkbox"
          checked={ageOk}
          onChange={(e) => {
            setAgeOk(e.target.checked);
            setFieldError(null);
          }}
          className="mt-1"
        />
        <span>
          Confirmo que tengo al menos{" "}
          <strong className="text-[var(--hh-text)]">14 años</strong>.
        </span>
      </label>

      <label className="flex cursor-pointer items-start gap-3 text-sm text-[var(--hh-muted)]">
        <input
          type="checkbox"
          checked={acceptLegal}
          onChange={(e) => {
            setAcceptLegal(e.target.checked);
            setFieldError(null);
          }}
          className="mt-1"
        />
        <span>
          Acepto la{" "}
          <Link
            href="/legal/privacidad"
            className="text-[var(--hh-warm)] underline-offset-2 hover:underline"
            target="_blank"
          >
            Política de privacidad
          </Link>{" "}
          y los{" "}
          <Link
            href="/legal/terminos"
            className="text-[var(--hh-warm)] underline-offset-2 hover:underline"
            target="_blank"
          >
            Términos de servicio
          </Link>
          .
        </span>
      </label>

      {fieldError ? (
        <p role="alert" className="text-sm text-[var(--hh-danger)]">
          {fieldError}
        </p>
      ) : null}
      {submitError ? (
        <p role="alert" className="text-sm text-[var(--hh-danger)]">
          {submitError}
        </p>
      ) : null}

      <button
        type="submit"
        className="hh-btn-primary"
        disabled={!canSubmit}
        aria-busy={submitting}
      >
        {submitting ? "Creando…" : "Crear cuenta"}
      </button>
    </form>
  );
}
