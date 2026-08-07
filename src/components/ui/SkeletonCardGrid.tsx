import { Skeleton, SkeletonRegion } from "./Skeleton";

type Props = {
  count?: number;
  label?: string;
};

/** Imita la grilla de tarjetas del catálogo Solo. */
export function SkeletonCardGrid({ count = 6, label = "Cargando…" }: Props) {
  return (
    <SkeletonRegion
      label={label}
      className="grid grid-cols-2 gap-3 sm:grid-cols-3"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="space-y-2 rounded-2xl border border-[var(--hh-line)] bg-[var(--hh-bg-elev)] p-3"
        >
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-3 w-3/4 rounded-full" />
          <Skeleton className="h-3 w-1/2 rounded-full" />
        </div>
      ))}
    </SkeletonRegion>
  );
}
