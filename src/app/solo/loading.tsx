import { SkeletonCardGrid } from "@/components/ui/SkeletonCardGrid";

export default function SoloLoading() {
  return (
    <main className="mx-auto w-full max-w-md px-5 py-8 md:max-w-5xl">
      <SkeletonCardGrid count={6} label="Cargando catálogo…" />
    </main>
  );
}
