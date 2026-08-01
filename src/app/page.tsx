import Link from "next/link";
import { HomeNav } from "@/components/home/HomeNav";
import { SplitBrandPage } from "@/components/layout/SplitBrandPage";

const secondary = [
  { href: "/mesa", label: "Crear mesa" },
  { href: "/mesa/unirse", label: "Unirse con código" },
] as const;

export default function HomePage() {
  return (
    <SplitBrandPage
      centerY
      hero={{ line1: "La barra", line2: "está lista", priority: true }}
      header={<HomeNav bare />}
    >
      <div className="flex w-full flex-col items-center">
        <Link
          href="/solo"
          className="hh-banner hh-animate-in mb-8 w-full lg:mb-10"
          style={{ animationDelay: "40ms" }}
        >
          <span className="text-[var(--hh-muted)]">
            Jugá sin cuenta o con tu usuario
          </span>
          <span aria-hidden className="text-[var(--hh-muted)]">
            →
          </span>
        </Link>

        <header
          className="hh-animate-in w-full text-center"
          style={{ animationDelay: "80ms" }}
        >
          <h1 className="hh-font-display text-[3.25rem] leading-[0.95] tracking-wide text-[var(--hh-text)] sm:text-6xl lg:text-7xl">
            HINCHA
            <span className="mt-1 block text-[var(--hh-warm)]">HUB</span>
          </h1>
          <p className="mx-auto mt-5 max-w-[18rem] text-base leading-snug text-[var(--hh-muted)] lg:max-w-sm lg:text-lg">
            La mesa de hinchas. Jugá solo o armá una mesa con código.
          </p>
        </header>

        <div
          className="hh-animate-in mt-10 flex w-full flex-col gap-3 lg:mt-12"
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
        </div>
      </div>
    </SplitBrandPage>
  );
}
