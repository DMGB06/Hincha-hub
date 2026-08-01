import type { CSSProperties } from "react";
import Link from "next/link";

const DISCLAIMER =
  "Hecho por fans. No afiliado a FIFA ni a clubes mencionados. Pensado para mayores de 14 años.";

type SiteFooterProps = {
  className?: string;
  style?: CSSProperties;
};

export function SiteFooter({ className = "", style }: SiteFooterProps) {
  return (
    <footer
      className={`mt-auto border-t border-[var(--hh-line)] pt-4 text-center text-xs leading-relaxed text-[var(--hh-muted)] ${className}`}
      style={style}
    >
      <p>{DISCLAIMER}</p>
      <nav
        aria-label="Documentos legales"
        className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1"
      >
        <Link
          href="/legal"
          className="underline-offset-2 transition hover:text-[var(--hh-text)] hover:underline"
        >
          Legal
        </Link>
        <Link
          href="/legal/privacidad"
          className="underline-offset-2 transition hover:text-[var(--hh-text)] hover:underline"
        >
          Privacidad
        </Link>
        <Link
          href="/legal/terminos"
          className="underline-offset-2 transition hover:text-[var(--hh-text)] hover:underline"
        >
          Términos
        </Link>
        <Link
          href="/legal/cookies"
          className="underline-offset-2 transition hover:text-[var(--hh-text)] hover:underline"
        >
          Cookies
        </Link>
      </nav>
    </footer>
  );
}
