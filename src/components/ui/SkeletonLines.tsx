import { Skeleton, SkeletonRegion } from "./Skeleton";

type Props = {
  lines?: number;
  label?: string;
};

const WIDTHS = ["w-full", "w-11/12", "w-3/4", "w-5/6", "w-2/3"];

/** Bloque de líneas de texto de ancho variable (perfil, resultado). */
export function SkeletonLines({ lines = 3, label = "Cargando…" }: Props) {
  return (
    <SkeletonRegion label={label} className="space-y-3">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className={`h-4 rounded-full ${WIDTHS[i % WIDTHS.length]}`}
        />
      ))}
    </SkeletonRegion>
  );
}
