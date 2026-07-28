import { ShellPlaceholder } from "@/components/ui/ShellPlaceholder";

type Props = { params: Promise<{ code: string }> };

export default async function MesaLobbyPage({ params }: Props) {
  const { code } = await params;
  return (
    <ShellPlaceholder
      title={`Mesa ${code.toUpperCase()}`}
      description="Lobby, rondas, scoreboard y Salir viven acá."
      versionHint="Mesas desde v0.2"
    />
  );
}
