import { Skeleton, SkeletonRegion } from "./Skeleton";

type Props = {
  rows?: number;
  label?: string;
};

/** Imita una fila de ranking: avatar circular + dos líneas de texto. */
export function SkeletonList({ rows = 5, label = "Cargando…" }: Props) {
  return (
    <SkeletonRegion label={label} className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 rounded-xl bg-[var(--hh-bg-elev)] p-3"
        >
          <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-2/5 rounded-full" />
            <Skeleton className="h-3 w-1/5 rounded-full" />
          </div>
        </div>
      ))}
    </SkeletonRegion>
  );
}
