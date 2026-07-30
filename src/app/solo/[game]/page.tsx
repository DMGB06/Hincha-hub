"use client";

import Link from "next/link";
import { use } from "react";
import { SiteFooter } from "@/components/legal/SiteFooter";
import { SoloPlay } from "@/components/solo/SoloPlay";

type Props = { params: Promise<{ game: string }> };

export default function SoloGamePage({ params }: Props) {
  const { game } = use(params);
  const title =
    game === "either_or"
      ? "Este o Aquel"
      : game === "trivia_speed"
        ? "Trivia Speed"
        : game;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-8 pt-8">
      <div className="mb-8 flex items-center justify-between gap-3">
        <Link
          href="/solo"
          className="text-sm text-[var(--hh-muted)] hover:text-[var(--hh-text)]"
        >
          ← Catálogo
        </Link>
        <span className="hh-font-display text-sm tracking-wide text-[var(--hh-warm)]">
          {title}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-center">
        <SoloPlay mode="practice" gameSlug={game} />
      </div>

      <SiteFooter />
    </main>
  );
}
