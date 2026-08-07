import { Skeleton, SkeletonRegion } from "./Skeleton";

type Props = {
  label?: string;
};

/** Silueta simple mientras se arma el SVG del avatar. Pensado para llenar
 * un contenedor con position:relative (usa absolute inset-0). */
export function SkeletonAvatar({ label = "Cargando hincha…" }: Props) {
  return (
    <SkeletonRegion
      label={label}
      className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4"
    >
      <Skeleton className="h-[35%] w-[45%] rounded-full" />
      <Skeleton className="h-[40%] w-[60%] rounded-2xl" />
    </SkeletonRegion>
  );
}
