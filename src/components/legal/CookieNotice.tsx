"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const STORAGE_KEY = "hh_cookie_notice_v1";

/**
 * Aviso de cookies (ePrivacy / transparencia).
 * Solo cookie técnica esencial `hh_guest` — sin analytics ni trackers.
 * No bloquea el uso: el consentimiento no es requisito para cookies estrictamente necesarias,
 * pero sí la información clara.
 */
export function CookieNotice() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const onLegal = pathname?.startsWith("/legal") ?? false;

  useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) !== "1") {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  function dismiss() {
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      /* ignore */
    }
    setVisible(false);
  }

  // En /legal/* el aviso tapa el texto (contacto, etc.) y es redundante.
  if (!visible || onLegal) return null;

  return (
    <>
      {/* Reserva scroll para que el aviso fixed no tape el final de la página */}
      <div className="h-44 shrink-0" aria-hidden />
      <div
        role="dialog"
        aria-label="Aviso de cookies"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-[var(--hh-line)] bg-[var(--hh-bg-elev)]/95 p-4 shadow-[0_-8px_32px_rgba(0,0,0,0.45)] backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-lg flex-col gap-3 text-sm text-[var(--hh-muted)]">
          <p className="text-[var(--hh-text)]">
            Usamos una cookie técnica esencial para mantener tu sesión de juego.
            No usamos Google Analytics ni otros rastreadores de publicidad.
          </p>
          <p className="text-xs">
            Más info en{" "}
            <Link
              href="/legal/cookies"
              className="text-[var(--hh-warm)] underline-offset-2 hover:underline"
            >
              Cookies
            </Link>{" "}
            y{" "}
            <Link
              href="/legal/privacidad"
              className="text-[var(--hh-warm)] underline-offset-2 hover:underline"
            >
              Privacidad
            </Link>
            .
          </p>
          <button
            type="button"
            className="hh-btn-primary w-full sm:w-auto sm:self-end"
            onClick={dismiss}
          >
            Entendido
          </button>
        </div>
      </div>
    </>
  );
}
