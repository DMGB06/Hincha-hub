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
      <p className="mt-2">
        <Link
          href="/legal"
          className="font-medium text-[var(--hh-warm)]/90 underline-offset-2 hover:underline"
        >
          Reglas / Legal
        </Link>
      </p>
    </footer>
  );
}
