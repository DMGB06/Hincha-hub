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
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-8 pt-16">
      <div className="flex flex-1 flex-col justify-center gap-10">
        <header className="hh-animate-in text-center">
          <p className="font-[family-name:var(--font-display)] text-5xl tracking-wide text-[var(--hh-text)] sm:text-6xl">
            HINCHA HUB
          </p>
          <p className="mt-3 text-base text-[var(--hh-muted)]">
            La mesa de hinchas
          </p>
        </header>

        <div
          className="hh-animate-in flex flex-col gap-3"
          style={{ animationDelay: "80ms" }}
        >
          <Link
            href="/solo"
            className="rounded-xl bg-[var(--hh-grass)] px-5 py-3.5 text-center text-base font-semibold text-[var(--hh-text)] transition hover:bg-[var(--hh-grass-bright)]"
          >
            Jugar como invitado
          </Link>

          {secondary.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-xl border border-[var(--hh-line)] bg-[var(--hh-bg-elev)]/60 px-5 py-3 text-center text-base text-[var(--hh-text)] transition hover:border-[var(--hh-grass)]"
            >
              {item.label}
            </Link>
          ))}

          <div className="flex items-center justify-center gap-3 pt-1 text-sm text-[var(--hh-muted)]">
            {tertiary.map((item, i) => (
              <span key={item.href} className="contents">
                {i > 0 ? <span aria-hidden>·</span> : null}
                <Link href={item.href} className="underline-offset-4 hover:underline">
                  {item.label}
                </Link>
              </span>
            ))}
          </div>
        </div>
      </div>

      <SiteFooter className="hh-animate-in" style={{ animationDelay: "140ms" }} />
    </main>
  );
}
