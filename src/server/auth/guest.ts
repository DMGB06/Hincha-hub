import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import {
  decodeGuestCookie,
  encodeGuestCookie,
} from "@/server/auth/guest-cookie";
import { store } from "@/server/store";

export const GUEST_COOKIE = "hh_guest";

export async function getOrCreateGuestId(): Promise<string> {
  const jar = await cookies();
  const existing = decodeGuestCookie(jar.get(GUEST_COOKIE)?.value);
  if (existing) {
    await store.upsertGuest(existing);
    return existing;
  }

  const id = randomUUID();
  await store.upsertGuest(id);
  jar.set(GUEST_COOKIE, encodeGuestCookie(id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return id;
}

export async function requireGuestId(): Promise<string> {
  return getOrCreateGuestId();
}
