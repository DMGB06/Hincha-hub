import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import {
  decodeGuestCookie,
  encodeGuestCookie,
} from "@/server/auth/guest-cookie";
import { store } from "@/server/store";

export const GUEST_COOKIE = "hh_guest";

const GUEST_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

function cookieMaxAge() {
  return 60 * 60 * 24 * 30;
}

export async function getOrCreateGuestId(): Promise<string> {
  const jar = await cookies();
  const existing = decodeGuestCookie(jar.get(GUEST_COOKIE)?.value);
  if (existing) {
    // No upsert en cada request: evita un RTT a Supabase por API call.
    return existing;
  }

  const id = randomUUID();
  await store.upsertGuest(id);
  jar.set(GUEST_COOKIE, encodeGuestCookie(id), {
    ...GUEST_COOKIE_OPTIONS,
    maxAge: cookieMaxAge(),
  });
  return id;
}

export async function requireGuestId(): Promise<string> {
  return getOrCreateGuestId();
}

/** Fija la cookie a un guest existente (login con usuario/contraseña). */
export async function setGuestCookie(guestId: string): Promise<void> {
  const jar = await cookies();
  jar.set(GUEST_COOKIE, encodeGuestCookie(guestId), {
    ...GUEST_COOKIE_OPTIONS,
    maxAge: cookieMaxAge(),
  });
}

/**
 * Corta el vínculo con la identidad local: el próximo request genera un guest
 * nuevo, así el borrado de perfil deja el navegador listo para volver a activar.
 */
export async function clearGuestCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(GUEST_COOKIE, "", { ...GUEST_COOKIE_OPTIONS, maxAge: 0 });
}
