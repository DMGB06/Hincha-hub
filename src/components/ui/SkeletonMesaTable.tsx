import { Skeleton, SkeletonRegion } from "./Skeleton";

const SEAT_ANGLES_DEG = [-90, -30, 30, 90, 150, 210];

function seatPosition(angleDeg: number) {
  const angle = (angleDeg * Math.PI) / 180;
  return {
    left: `${50 + 42 * Math.cos(angle)}%`,
    top: `${50 + 38 * Math.sin(angle)}%`,
  };
}

type Props = {
  label?: string;
};

/** Aproxima la forma real de MesaTable (óvalo + sillas alrededor) mientras
 * se conecta el WebSocket de la mesa. */
export function SkeletonMesaTable({ label = "Conectando…" }: Props) {
  return (
    <SkeletonRegion
      label={label}
      className="relative mx-auto aspect-[4/3] w-full max-w-sm"
    >
      <Skeleton className="absolute left-1/2 top-1/2 h-[55%] w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-[50%]" />
      {SEAT_ANGLES_DEG.map((angle, i) => (
        <Skeleton
          key={i}
          className="absolute h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full md:h-12 md:w-12"
          style={seatPosition(angle)}
        />
      ))}
    </SkeletonRegion>
  );
}
