import Link from "next/link";
import { SiteFooter } from "@/components/legal/SiteFooter";

type ShellPlaceholderProps = {
  title: string;
  description: string;
  versionHint?: string;
};

export function ShellPlaceholder({
  title,
  description,
  versionHint = "Próximamente",
}: ShellPlaceholderProps) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-8 pt-8">
      <div className="mb-10 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="text-sm font-medium text-[var(--hh-muted)] underline-offset-2 transition hover:text-[var(--hh-text)] hover:underline"
        >
          ← Volver
        </Link>
        <Link
          href="/"
          className="hh-font-display text-sm tracking-wide text-[var(--hh-warm)]"
        >
          HINCHA HUB
        </Link>
      </div>

      <div className="hh-animate-in flex flex-1 flex-col justify-center gap-4">
        <p className="hh-chip-warm w-fit">{versionHint}</p>
        <h1 className="hh-font-display text-3xl tracking-wide text-[var(--hh-text)]">
          {title}
        </h1>
        <p className="max-w-sm text-base leading-relaxed text-[var(--hh-muted)]">
          {description}
        </p>
        <Link href="/" className="hh-btn-secondary mt-4 max-w-xs">
          Ir al inicio
        </Link>
      </div>

      <SiteFooter />
    </main>
  );
}
