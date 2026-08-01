"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, isClientApiError } from "@/lib/client-api";

type ProfileLite = { alias: string };

function IconTrophy({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M8 21h8" />
      <path d="M12 17v4" />
      <path d="M7 4h10v4a5 5 0 0 1-10 0V4Z" />
      <path d="M17 6h1.5a2.5 2.5 0 0 1 0 5H17" />
      <path d="M7 6H5.5a2.5 2.5 0 0 0 0 5H7" />
    </svg>
  );
}

function IconUser({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5.5 19.5a6.5 6.5 0 0 1 13 0" />
    </svg>
  );
}

export function HomeNav({ bare = false }: { bare?: boolean }) {
  const [alias, setAlias] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const me = await api<ProfileLite>("/api/me");
        if (!cancelled) setAlias(me.alias);
      } catch (err) {
        if (cancelled) return;
        if (isClientApiError(err) && err.code === "PROFILE_NOT_FOUND") {
          setAlias(null);
          return;
        }
        setAlias(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const profileLabel = alias ? `Perfil de ${alias}` : "Mi perfil";
  const initial = alias?.slice(0, 1).toUpperCase() ?? null;

  const inner = (
    <>
      <Link
        href="/"
        className="hh-font-display text-lg tracking-wide text-[var(--hh-text)] transition hover:opacity-90"
      >
        hincha<span className="text-[var(--hh-warm)]">hub</span>
      </Link>

      <nav aria-label="Cuenta y rankings" className="flex items-center gap-2">
        <Link
          href="/rankings"
          className="hh-icon-btn"
          aria-label="Rankings"
          title="Rankings"
        >
          <IconTrophy className="h-5 w-5" />
        </Link>
        <Link
          href="/perfil"
          className="hh-icon-btn"
          aria-label={profileLabel}
          title={profileLabel}
        >
          {initial ? (
            <span className="hh-font-display text-sm leading-none text-[var(--hh-warm)]">
              {initial}
            </span>
          ) : (
            <IconUser className="h-5 w-5" />
          )}
        </Link>
      </nav>
    </>
  );

  if (bare) {
    return (
      <header className="hh-animate-in relative z-20 flex items-center justify-between gap-4">
        {inner}
      </header>
    );
  }

  return (
    <header className="hh-animate-in relative z-20 flex items-center justify-between gap-4 hh-page-x pt-6 lg:pt-8">
      {inner}
    </header>
  );
}
