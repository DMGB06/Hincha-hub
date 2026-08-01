import { normalizeNick, validateNick } from "@/domain/nick";

export type AliasValidation =
  | { ok: true; alias: string }
  | { ok: false; reason: string };

export function normalizeProfileAlias(raw: string): string {
  return normalizeNick(raw);
}

export function validateProfileAlias(raw: string): AliasValidation {
  const result = validateNick(raw);
  return result.ok
    ? { ok: true, alias: result.nick }
    : { ok: false, reason: result.reason };
}
