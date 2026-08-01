"use client";

import { useLayoutEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { MesaRoom } from "@/components/mesa/MesaRoom";
import { loadMesaSession, type MesaSession } from "@/lib/mesa-session";

export default function MesaCodePage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const code = String(params.code || "").toUpperCase();
  const [stored, setStored] = useState<MesaSession | null>(null);
  const [missing, setMissing] = useState(false);

  // useLayoutEffect: lee credenciales antes del paint → sin pantalla "Cargando mesa…"
  useLayoutEffect(() => {
    const session = loadMesaSession(code);
    if (!session) {
      setMissing(true);
      router.replace("/mesa/unirse");
      return;
    }
    setStored(session);
  }, [code, router]);

  if (missing || !stored) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md items-center px-5 md:max-w-2xl">
        <p className="text-[var(--hh-muted)]">
          {missing ? "Redirigiendo…" : "Entrando a la mesa…"}
        </p>
      </main>
    );
  }

  return (
    <MesaRoom
      code={code}
      memberId={stored.memberId}
      roomToken={stored.roomToken}
      partyHost={stored.partyHost}
    />
  );
}
