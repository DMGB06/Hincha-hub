import Link from "next/link";
import { SiteFooter } from "@/components/legal/SiteFooter";
import { ActivateProfileForm } from "@/components/profile/ActivateProfileForm";

export default function ActivarPerfilPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-8 pt-8">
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
            Crear cuenta
          </h1>
          <p className="mt-2 text-[var(--hh-muted)]">
            Usuario y contraseña. Sin correo: guardá tu contraseña, no hay
            recuperación por email.
          </p>
        </div>

        <ActivateProfileForm />

        <Link
          href="/perfil/entrar"
          className="text-center text-sm text-[var(--hh-muted)] underline-offset-4 hover:underline"
        >
          Ya tengo cuenta — entrar
        </Link>
      </div>

      <SiteFooter />
    </main>
  );
}
