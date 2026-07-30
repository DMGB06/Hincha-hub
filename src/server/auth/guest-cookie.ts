import { createHmac, timingSafeEqual } from "crypto";

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function cookieSecret(): string {
  const secret = process.env.GUEST_COOKIE_SECRET?.trim();
  if (!secret) throw new Error("Falta la variable GUEST_COOKIE_SECRET.");
  return secret;
}

export function signature(id: string): string {
  return createHmac("sha256", cookieSecret()).update(id).digest("base64url");
}

export function encodeGuestCookie(id: string): string {
  return `${id}.${signature(id)}`;
}

export function decodeGuestCookie(value: string | undefined): string | null {
  if (!value) return null;
  const separator = value.lastIndexOf(".");
  if (separator < 1) return null;
  const id = value.slice(0, separator);
  const received = value.slice(separator + 1);
  if (!UUID_V4.test(id)) return null;
  const expected = signature(id);
  const receivedBuffer = Buffer.from(received);
  const expectedBuffer = Buffer.from(expected);
  if (
    receivedBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(receivedBuffer, expectedBuffer)
  ) {
    return null;
  }
  return id;
}
