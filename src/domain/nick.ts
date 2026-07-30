const NICK_MIN = 3;
const NICK_MAX = 16;

export function normalizeNick(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export function validateNick(raw: string): { ok: true; nick: string } | { ok: false; reason: string } {
  const nick = normalizeNick(raw);
  if (!nick || !nick.replace(/\s/g, "")) {
    return { ok: false, reason: "El nick no puede estar vacío." };
  }
  if (nick.length < NICK_MIN || nick.length > NICK_MAX) {
    return {
      ok: false,
      reason: `El nick debe tener entre ${NICK_MIN} y ${NICK_MAX} caracteres.`,
    };
  }
  return { ok: true, nick };
}
