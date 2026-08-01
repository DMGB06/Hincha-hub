"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  DEFAULT_AVATAR_LOOK,
  type AvatarCatalog,
  type AvatarLook,
} from "@/domain/avatar";
import { assembleLayers } from "@/components/avatar/assembleLayers";
import {
  applyTints,
  sanitizeSvgMarkup,
} from "@/components/avatar/applyTints";
import {
  avatarMotionClass,
  resolveAvatarMotion,
  type AvatarMotion,
} from "@/components/avatar/motion";
import { loadAvatarCatalog } from "@/lib/avatar/loadCatalog";

export type { AvatarMotion };

type AvatarViewProps = {
  look?: AvatarLook;
  catalog?: AvatarCatalog;
  /** Ancho/alto CSS del cuadrado (default 280). */
  size?: number;
  className?: string;
  label?: string;
  /**
   * AV5: `idle` bounce suave · `celebrate` festejo corto · `none` estático.
   * Se anula automáticamente con prefers-reduced-motion.
   */
  motion?: AvatarMotion;
  /** Variante idle más suave (thumbs / listas). */
  softIdle?: boolean;
  /** Se dispara al terminar celebrate (CSS animationend). */
  onCelebrateEnd?: () => void;
};

const svgCache = new Map<string, Promise<string>>();

/**
 * Une las capas (ya ordenadas por z) en UN solo <svg>. Todas las capas
 * comparten viewBox 0 0 1024 1024 y fill="none", así que el resultado es
 * visualmente idéntico a apilarlas, pero el DOM pasa de ~13 sub-árboles
 * SVG posicionados con z-index a un único elemento (mucho menos memoria
 * y una sola capa de compositing cuando el avatar está animado).
 */
function composeSvgLayers(layerMarkups: string[]): string {
  const inner = layerMarkups
    .map((markup) => {
      const match = /^<svg[^>]*>([\s\S]*)<\/svg>\s*$/.exec(markup.trim());
      return `<g fill="none">${match ? match[1] : markup}</g>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">${inner}</svg>`;
}

function fetchSvg(src: string): Promise<string> {
  const cached = svgCache.get(src);
  if (cached) return cached;
  const cacheMode: RequestCache =
    process.env.NODE_ENV === "development" ? "no-store" : "force-cache";
  const promise = fetch(src, { cache: cacheMode }).then(async (res) => {
    if (!res.ok) throw new Error(`No se pudo cargar ${src}`);
    return sanitizeSvgMarkup(await res.text());
  });
  // Memorizar siempre: cada capa se baja UNA vez por sesión aunque haya
  // muchos avatares o cambios de look. Tras regenerar assets, un reload
  // de la página trae la versión nueva. Los fallos no se memorizan.
  svgCache.set(src, promise);
  promise.catch(() => svgCache.delete(src));
  return promise;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return reduced;
}

export function AvatarView({
  look = DEFAULT_AVATAR_LOOK,
  catalog: catalogProp,
  size = 280,
  className = "",
  label = "Avatar hincha",
  motion = "idle",
  softIdle = false,
  onCelebrateEnd,
}: AvatarViewProps) {
  const [catalog, setCatalog] = useState<AvatarCatalog | null>(
    catalogProp ?? null,
  );
  const [svgHtml, setSvgHtml] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const prefersReduced = usePrefersReducedMotion();
  const effectiveMotion = resolveAvatarMotion(motion, prefersReduced);

  // Fallback: si por lo que sea no llega el animationend (animación
  // deshabilitada por el UA, etc.), volver a idle igual para no dejar
  // el botón Festejar trabado.
  useEffect(() => {
    if (motion !== "celebrate") return;
    const t = setTimeout(() => onCelebrateEnd?.(), 1200);
    return () => clearTimeout(t);
  }, [motion, onCelebrateEnd]);

  useEffect(() => {
    if (catalogProp) {
      setCatalog(catalogProp);
      return;
    }
    let cancelled = false;
    void loadAvatarCatalog()
      .then((c) => {
        if (!cancelled) setCatalog(c);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "No se pudo cargar el catálogo.",
          );
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [catalogProp]);

  // Reconstruir solo cuando cambia el CONTENIDO del look, no la identidad
  // del objeto: los padres suelen crear un look nuevo en cada render (p. ej.
  // resolveAvatarLook) y con relojes de 250ms eso re-armaba todas las capas
  // SVG varias veces por segundo sin cambio visual alguno.
  const lookKey = JSON.stringify(look);
  const lookRef = useRef(look);
  lookRef.current = look;

  useEffect(() => {
    if (!catalog) return;
    let cancelled = false;
    // No volver a "Cargando…" en cada cambio de look: se mantiene el avatar
    // anterior visible y se reemplaza cuando el nuevo está listo (sin parpadeo).
    setError(null);

    async function build() {
      try {
        const assembled = assembleLayers(lookRef.current, catalog!);
        const rendered = await Promise.all(
          assembled.map(async (layer) => {
            const raw = layer.inlineSvg
              ? sanitizeSvgMarkup(layer.inlineSvg)
              : await fetchSvg(layer.src!);
            return applyTints(raw, layer.tints);
          }),
        );
        if (!cancelled) {
          setSvgHtml(composeSvgLayers(rendered));
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "No se pudo armar el avatar.",
          );
          setLoading(false);
        }
      }
    }

    void build();
    return () => {
      cancelled = true;
    };
  }, [catalog, lookKey]);

  const frameStyle: CSSProperties = {
    width: size,
    height: size,
    position: "relative",
  };

  let motionClass = avatarMotionClass(effectiveMotion);
  if (effectiveMotion === "idle" && softIdle) {
    motionClass = "hh-avatar-motion hh-avatar-motion--idle-soft";
  }

  return (
    <div
      className={className}
      style={frameStyle}
      role="img"
      aria-label={label}
    >
      {loading ? (
        <p
          className="absolute inset-0 flex items-center justify-center text-sm text-[var(--hh-muted)]"
          role="status"
        >
          Cargando hincha…
        </p>
      ) : null}
      {error ? (
        <p
          className="absolute inset-0 flex items-center justify-center p-3 text-center text-sm text-[var(--hh-danger)]"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      {!loading && !error && svgHtml ? (
        <div
          className={motionClass}
          onAnimationEnd={(e) => {
            if (
              e.target === e.currentTarget &&
              effectiveMotion === "celebrate"
            ) {
              onCelebrateEnd?.();
            }
          }}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 [&>svg]:h-full [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: svgHtml }}
          />
        </div>
      ) : null}
    </div>
  );
}
