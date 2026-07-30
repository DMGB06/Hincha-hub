// Firma/verificación de roomToken con Web Crypto para que corra igual en Node
// (Next) y en el runtime de PartyKit, sin round-trips HTTP entre procesos.

export type RoomTokenPayload = {
  roomId: string;
  memberId: string;
  guestId: string;
  code: string;
  exp: number;
};

export const ROOM_TOKEN_TTL_SEC = 60 * 60 * 2;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(base64 + padding);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function equalsConstantTime(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function sign(secret: string, body: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(body));
  return toBase64Url(new Uint8Array(mac));
}

export async function signRoomToken(
  secret: string,
  payload: Omit<RoomTokenPayload, "exp">,
  ttlSec: number = ROOM_TOKEN_TTL_SEC,
): Promise<string> {
  const full: RoomTokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSec,
  };
  const body = toBase64Url(encoder.encode(JSON.stringify(full)));
  return `${body}.${await sign(secret, body)}`;
}

export async function verifyRoomToken(
  secret: string,
  token: string,
): Promise<RoomTokenPayload | null> {
  const separator = token.lastIndexOf(".");
  if (separator < 1) return null;

  const body = token.slice(0, separator);
  const received = token.slice(separator + 1);
  if (!equalsConstantTime(received, await sign(secret, body))) return null;

  try {
    const payload = JSON.parse(
      decoder.decode(fromBase64Url(body)),
    ) as RoomTokenPayload;
    if (
      !payload.roomId ||
      !payload.memberId ||
      !payload.guestId ||
      !payload.code
    ) {
      return null;
    }
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}
