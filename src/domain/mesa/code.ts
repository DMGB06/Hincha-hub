const CODE_RE = /^GOL-[A-Z0-9]{4}$/;
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function isValidRoomCode(code: string): boolean {
  return CODE_RE.test(code);
}

export function normalizeRoomCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

/** Genera GOL-XXXX; `rng` inyectable para tests. */
export function generateRoomCode(rng: () => number = Math.random): string {
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += ALPHABET[Math.floor(rng() * ALPHABET.length) % ALPHABET.length];
  }
  return `GOL-${suffix}`;
}
