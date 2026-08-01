"use client";

import Link from "next/link";
import { SiteFooter } from "@/components/legal/SiteFooter";
import { SoloPlay } from "@/components/solo/SoloPlay";

export default function SoloDailyPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-8 pt-8 md:max-w-3xl md:px-8">
      <div className="mb-8 flex items-center justify-between gap-3">
        <Link
          href="/solo"
          className="text-sm text-[var(--hh-muted)] hover:text-[var(--hh-text)]"
        >
          ← Catálogo
        </Link>
        <span className="hh-font-display text-sm tracking-wide text-[var(--hh-warm)]">
          Daily
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-center">
        <SoloPlay mode="daily" />
      </div>

      <SiteFooter />
    </main>
  );
}
