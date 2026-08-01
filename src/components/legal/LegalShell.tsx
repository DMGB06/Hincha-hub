import Link from "next/link";
import type { ReactNode } from "react";
import { SplitBrandPage } from "@/components/layout/SplitBrandPage";

export function LegalShell({
  title,
  children,
  backHref = "/legal",
  backLabel = "← Legal",
  heroLine1 = "HINCHA",
  heroLine2 = "HUB",
}: {
  title: string;
  children: ReactNode;
  backHref?: string;
  backLabel?: string;
  heroLine1?: string;
  heroLine2?: string;
}) {
  return (
    <SplitBrandPage
      hero={{ line1: heroLine1, line2: heroLine2 }}
      header={
        <div className="flex items-center justify-between gap-3">
          <Link
            href={backHref}
            className="text-sm font-medium text-[var(--hh-muted)] underline-offset-2 transition hover:text-[var(--hh-text)] hover:underline"
          >
            {backLabel}
          </Link>
          <span className="hh-font-display text-sm tracking-wide text-[var(--hh-muted)]">
            HINCHA HUB
          </span>
        </div>
      }
    >
      <article className="hh-animate-in flex flex-col gap-4 text-sm leading-relaxed text-[var(--hh-muted)]">
        <h1 className="hh-font-display text-3xl tracking-wide text-[var(--hh-text)]">
          {title}
        </h1>
        {children}
      </article>
    </SplitBrandPage>
  );
}

export function LegalSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="mt-2 space-y-2">
      <h2
        id={id}
        className="hh-font-display text-xl tracking-wide text-[var(--hh-text)]"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}
