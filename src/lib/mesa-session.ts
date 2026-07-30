export type MesaSession = {
  memberId: string;
  roomToken: string;
  partyHost: string;
};

export function mesaSessionKey(code: string): string {
  return `hh_mesa_${code.toUpperCase()}`;
}

export function saveMesaSession(code: string, session: MesaSession): void {
  sessionStorage.setItem(mesaSessionKey(code), JSON.stringify(session));
}

export function loadMesaSession(code: string): MesaSession | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(mesaSessionKey(code));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as MesaSession;
    if (!parsed.memberId || !parsed.roomToken || !parsed.partyHost) return null;
    return parsed;
  } catch {
    return null;
  }
}
