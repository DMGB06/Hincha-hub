import type { CSSProperties, ReactNode } from "react";

type SkeletonProps = {
  className?: string;
  style?: CSSProperties;
};

/** Bloque visual con shimmer. Sin semántica propia — quien lo usa es
 * responsable de envolverlo en SkeletonRegion para la accesibilidad. */
export function Skeleton({ className = "", style }: SkeletonProps) {
  return <div className={`hh-skeleton ${className}`} style={style} />;
}

type SkeletonRegionProps = {
  label?: string;
  className?: string;
  children: ReactNode;
};

/** Agrupa uno o más Skeleton bajo un único anuncio de carga para lectores
 * de pantalla (role="status" + aria-busy), en vez de uno por bloque. */
export function SkeletonRegion({
  label = "Cargando…",
  className = "",
  children,
}: SkeletonRegionProps) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
