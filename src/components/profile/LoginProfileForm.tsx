"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { validateProfileAlias } from "@/domain/profile/alias";
import { validatePasswordForLogin } from "@/domain/profile/password";
import { PasswordField } from "@/components/profile/PasswordField";
import { api, isClientApiError } from "@/lib/client-api";
import { clearPageCache } from "@/lib/page-cache";

type Props = {
  onSuccessHref?: string;
};

export function LoginProfileForm({ onSuccessHref = "/perfil" }: Props) {
  const router = useRouter();
  const [alias, setAlias] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const validatedAlias = validateProfileAlias(alias);
    if (!validatedAlias.ok) {
      setError(validatedAlias.reason);
      return;
    }
    const validatedPassword = validatePasswordForLogin(password);
    if (!validatedPassword.ok) {
      setError(validatedPassword.reason);
      return;
    }
    setSubmitting(true);
    try {
      await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          alias: validatedAlias.alias,
          password: validatedPassword.password,
        }),
      });
      // Cambió la identidad: los datos cacheados de páginas ya no valen.
      clearPageCache();
      router.replace(onSuccessHref);
    } catch (err) {
      setError(
        isClientApiError(err)
          ? err.message
          : err instanceof Error
            ? err.message
            : "No se pudo iniciar sesión.",
      );
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <label className="block text-sm text-[var(--hh-muted)]">
        Usuario
        <input
          value={alias}
          onChange={(e) => {
            setAlias(e.target.value);
            setError(null);
          }}
          required
          autoComplete="username"
          spellCheck={false}
          className="mt-2 w-full rounded-xl border border-[var(--hh-line)] bg-[var(--hh-surface)] px-4 py-3 text-[var(--hh-text)] outline-none focus:border-[var(--hh-warm)]"
          placeholder="Hincha12"
        />
      </label>
      <PasswordField
        id="login-password"
        label="Contraseña"
        value={password}
        onChange={(value) => {
          setPassword(value);
          setError(null);
        }}
        required
        autoComplete="current-password"
      />
      {error ? (
        <p role="alert" className="text-sm text-[var(--hh-danger)]">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        className="hh-btn-primary"
        disabled={submitting}
        aria-busy={submitting}
      >
        {submitting ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
