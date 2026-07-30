import Link from "next/link";
import { SiteFooter } from "@/components/legal/SiteFooter";

export default function LegalPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-8 pt-8">
      <div className="mb-10 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="text-sm font-medium text-[var(--hh-muted)] underline-offset-2 transition hover:text-[var(--hh-text)] hover:underline"
        >
          ← Volver
        </Link>
        <span className="hh-font-display text-sm tracking-wide text-[var(--hh-warm)]">
          HINCHA HUB
        </span>
      </div>

      <article className="hh-animate-in flex flex-1 flex-col gap-4 text-sm leading-relaxed text-[var(--hh-muted)]">
        <p className="hh-chip-warm w-fit">Legal</p>
        <h1 className="hh-font-display text-3xl tracking-wide text-[var(--hh-text)]">
          Reglas / Legal
        </h1>
        <p className="text-base text-[var(--hh-text)]">
          Hecho por fans. No afiliado a FIFA ni a clubes mencionados. Pensado
          para mayores de 14 años.
        </p>
        <p>
          HINCHA HUB es un juego de mesa web entre amigos. No usamos logos
          oficiales ni fotos de jugadores con derechos de imagen.
        </p>
        <p>
          Contenido editorial de trivia y nombres en texto; avatares genéricos.
        </p>
        <p className="text-[var(--hh-warm)]">
          Política de privacidad ampliada: v0.3.
        </p>
      </article>

      <SiteFooter />
    </main>
  );
}
