import { ShellPlaceholder } from "@/components/ui/ShellPlaceholder";

type Props = { params: Promise<{ game: string }> };

export default async function SoloGamePage({ params }: Props) {
  const { game } = await params;
  return (
    <ShellPlaceholder
      title={`Solo · ${game}`}
      description="Pantalla de Practice / Daily del minijuego."
      versionHint="Jugable desde v0.1"
    />
  );
}
