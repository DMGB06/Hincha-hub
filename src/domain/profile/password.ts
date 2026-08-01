const PASSWORD_MIN = 8;
const PASSWORD_MAX = 72;

/** Caracteres especiales aceptados (ASCII seguro para formularios). */
const SPECIAL_RE = /[!@#$%^&*()_+\-=[\]{}|;:'",.<>/?`~\\]/;

export type PasswordRuleId =
  | "length"
  | "upper"
  | "lower"
  | "digit"
  | "special"
  | "noSpaces";

export type PasswordRule = {
  id: PasswordRuleId;
  label: string;
  ok: boolean;
};

export type PasswordValidation =
  | { ok: true; password: string }
  | { ok: false; reason: string };

export function evaluatePassword(raw: string): PasswordRule[] {
  const value = typeof raw === "string" ? raw : "";
  return [
    {
      id: "length",
      label: `Entre ${PASSWORD_MIN} y ${PASSWORD_MAX} caracteres`,
      ok: value.length >= PASSWORD_MIN && value.length <= PASSWORD_MAX,
    },
    {
      id: "upper",
      label: "Al menos una mayúscula (A–Z)",
      ok: /[A-Z]/.test(value),
    },
    {
      id: "lower",
      label: "Al menos una minúscula (a–z)",
      ok: /[a-z]/.test(value),
    },
    {
      id: "digit",
      label: "Al menos un número (0–9)",
      ok: /\d/.test(value),
    },
    {
      id: "special",
      label: "Al menos un símbolo (!@#$%…)",
      ok: SPECIAL_RE.test(value),
    },
    {
      id: "noSpaces",
      label: "Sin espacios",
      ok: value.length > 0 && !/\s/.test(value),
    },
  ];
}

/** Política estricta al crear / cambiar contraseña. */
export function validatePassword(raw: string): PasswordValidation {
  if (typeof raw !== "string") {
    return { ok: false, reason: "La contraseña no es válida." };
  }
  const rules = evaluatePassword(raw);
  const failed = rules.find((rule) => !rule.ok);
  if (failed) {
    return {
      ok: false,
      reason:
        failed.id === "length" && raw.length > PASSWORD_MAX
          ? `La contraseña no puede superar ${PASSWORD_MAX} caracteres.`
          : failed.id === "length"
            ? `La contraseña debe tener al menos ${PASSWORD_MIN} caracteres.`
            : `La contraseña no cumple: ${failed.label.toLowerCase()}.`,
    };
  }
  return { ok: true, password: raw };
}

/**
 * Login: no exige complejidad (cuentas viejas pueden tener passwords más simples).
 * Solo acota longitud para el hash.
 */
export function validatePasswordForLogin(raw: string): PasswordValidation {
  if (typeof raw !== "string" || raw.length < 1) {
    return { ok: false, reason: "Ingresá tu contraseña." };
  }
  if (raw.length > PASSWORD_MAX) {
    return {
      ok: false,
      reason: `La contraseña no puede superar ${PASSWORD_MAX} caracteres.`,
    };
  }
  return { ok: true, password: raw };
}

export const PASSWORD_POLICY_SUMMARY =
  "Mín. 8 caracteres, mayúscula, minúscula, número y símbolo. Sin espacios.";
