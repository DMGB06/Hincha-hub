import Link from "next/link";
import { SiteFooter } from "@/components/legal/SiteFooter";
import { LoginProfileForm } from "@/components/profile/LoginProfileForm";

export default function EntrarPerfilPage() {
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
            Entrar
          </h1>
          <p className="mt-2 text-[var(--hh-muted)]">
            Usá tu usuario y contraseña en este u otro dispositivo.
          </p>
        </div>

        <LoginProfileForm />

        <Link
          href="/perfil/activar"
          className="text-center text-sm text-[var(--hh-muted)] underline-offset-4 hover:underline"
        >
          Crear cuenta nueva
        </Link>
      </div>

      <SiteFooter />
    </main>
  );
}
