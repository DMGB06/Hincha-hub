import Link from "next/link";
import { SplitBrandPage } from "@/components/layout/SplitBrandPage";
import { PASSWORD_HINT } from "@/lib/profile-ui";

const docs = [
  {
    href: "/legal/privacidad",
    title: "Política de privacidad",
    blurb: "Qué datos tratamos y tus derechos (RGPD)",
  },
  {
    href: "/legal/terminos",
    title: "Términos de servicio",
    blurb: "Reglas de uso, edad y responsabilidad",
  },
  {
    href: "/legal/cookies",
    title: "Política de cookies",
    blurb: "Qué guarda el sitio en tu navegador",
  },
] as const;

export default function LegalHubPage() {
  return (
    <SplitBrandPage
      centerY
      hero={{ line1: "HINCHA", line2: "HUB" }}
      header={
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="text-sm font-medium text-[var(--hh-muted)] underline-offset-2 transition hover:text-[var(--hh-text)] hover:underline"
          >
            ← Volver
          </Link>
          <span className="hh-font-display text-sm tracking-wide text-[var(--hh-muted)]">
            HINCHA HUB
          </span>
        </div>
      }
    >
      <article className="hh-animate-in flex flex-col gap-4 text-sm leading-relaxed text-[var(--hh-muted)]">
        <h1 className="hh-font-display text-3xl tracking-wide text-[var(--hh-text)]">
          Legal
        </h1>
        <p className="text-base text-[var(--hh-text)]">
          Hecho por fans. No afiliado a FIFA ni a clubes mencionados. Pensado
          para mayores de 14 años.
        </p>
        <p>
          HINCHA HUB es un juego web entre amigos. No usamos logos oficiales ni
          fotos de jugadores con derechos de imagen. No pedimos email, teléfono
          ni nombre real.
        </p>
        <p>{PASSWORD_HINT}</p>

        <ul className="mt-4 space-y-3">
          {docs.map((doc) => (
            <li key={doc.href}>
              <Link
                href={doc.href}
                className="block rounded-xl border border-[var(--hh-line)] bg-[var(--hh-surface)] px-4 py-3 text-[var(--hh-text)] transition hover:border-[var(--hh-warm)]/40"
              >
                {doc.title}
                <span className="mt-1 block text-xs text-[var(--hh-muted)]">
                  {doc.blurb}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </article>
    </SplitBrandPage>
  );
}
