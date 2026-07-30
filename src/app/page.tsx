import Link from "next/link";
import { SiteFooter } from "@/components/legal/SiteFooter";

const secondary = [
  { href: "/mesa", label: "Crear mesa" },
  { href: "/mesa/unirse", label: "Unirse con código" },
] as const;

const tertiary = [
  { href: "/rankings", label: "Rankings" },
  { href: "/auth", label: "Entrar / Crear cuenta" },
] as const;

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-8 pt-8">
      <div className="hh-animate-in mb-10 flex items-center justify-between">
        <p className="hh-font-display text-lg tracking-wide text-[var(--hh-text)]">
          hincha<span className="text-[var(--hh-warm)]">hub</span>
        </p>
        <Link
          href="/auth"
          className="text-sm text-[var(--hh-muted)] transition hover:text-[var(--hh-text)]"
        >
          Entrar
        </Link>
      </div>

      <Link
        href="/solo"
        className="hh-banner hh-animate-in mb-10"
        style={{ animationDelay: "40ms" }}
      >
        <span className="text-[var(--hh-muted)]">
          Listo para la barra · jugá sin cuenta
        </span>
        <span aria-hidden className="text-[var(--hh-muted)]">
          →
        </span>
      </Link>

      <div className="relative flex flex-1 flex-col justify-center gap-10">
        <header
          className="hh-animate-in text-center"
          style={{ animationDelay: "80ms" }}
        >
          <h1 className="hh-font-display text-[3.25rem] leading-[0.95] tracking-wide text-[var(--hh-text)] sm:text-6xl">
            HINCHA
            <span className="mt-1 block text-[var(--hh-warm)]">HUB</span>
          </h1>
          <p className="mx-auto mt-5 max-w-[16.5rem] text-base leading-snug text-[var(--hh-muted)]">
            La mesa de hinchas. Solo o con código — simple y rápido.
          </p>
        </header>

        <div
          className="hh-animate-in flex flex-col gap-3"
          style={{ animationDelay: "120ms" }}
        >
          <Link href="/solo" className="hh-btn-primary">
            Jugar como invitado
          </Link>

          {secondary.map((item) => (
            <Link key={item.href} href={item.href} className="hh-btn-secondary">
              {item.label}
            </Link>
          ))}

          <nav
            aria-label="Más opciones"
            className="flex items-center justify-center gap-3 pt-2 text-sm text-[var(--hh-muted)]"
          >
            {tertiary.map((item, i) => (
              <span key={item.href} className="contents">
                {i > 0 ? <span aria-hidden>·</span> : null}
                <Link
                  href={item.href}
                  className="underline-offset-4 transition hover:text-[var(--hh-text)] hover:underline"
                >
                  {item.label}
                </Link>
              </span>
            ))}
          </nav>
        </div>
      </div>

      <SiteFooter
        className="hh-animate-in"
        style={{ animationDelay: "160ms" }}
      />
    </main>
  );
}
