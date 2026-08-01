"use client";

import { useEffect, useState } from "react";
import { api, isClientApiError } from "@/lib/client-api";

/**
 * Prefill nick/alias desde la cuenta o el guest.
 * Si hay perfil, usa el alias; si no, el nick de guest si existe.
 */
export function usePreferredNick() {
  const [nick, setNick] = useState("");
  const [fromAccount, setFromAccount] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const me = await api<{ alias: string }>("/api/me");
        if (cancelled) return;
        setNick(me.alias);
        setFromAccount(true);
      } catch (err) {
        if (cancelled) return;
        if (!(isClientApiError(err) && err.code === "PROFILE_NOT_FOUND")) {
          /* ignore other errors for prefill */
        }
        try {
          const guest = await api<{ nick: string | null }>("/api/guest/session", {
            method: "POST",
            body: "{}",
          });
          if (cancelled) return;
          if (guest.nick) setNick(guest.nick);
        } catch {
          /* leave empty */
        }
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { nick, setNick, fromAccount, ready };
}
