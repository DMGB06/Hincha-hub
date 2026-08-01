import { describe, expect, it } from "vitest";
import {
  evaluatePassword,
  validatePassword,
  validatePasswordForLogin,
} from "@/domain/profile/password";

describe("validatePassword", () => {
  it("acepta contraseñas fuertes", () => {
    expect(validatePassword("Hincha1!")).toEqual({
      ok: true,
      password: "Hincha1!",
    });
  });

  it("rechaza sin mayúscula, número o símbolo", () => {
    expect(validatePassword("hincha123").ok).toBe(false);
    expect(validatePassword("Hinchaaaa").ok).toBe(false);
    expect(validatePassword("Hincha12").ok).toBe(false);
    expect(validatePassword("HINCHA1!").ok).toBe(false);
  });

  it("rechaza cortas, largas o con espacios", () => {
    expect(validatePassword("Hi1!").ok).toBe(false);
    expect(validatePassword(`A1!${"a".repeat(70)}`).ok).toBe(false);
    expect(validatePassword("Hincha 1!").ok).toBe(false);
  });

  it("expone checklist de reglas", () => {
    const rules = evaluatePassword("abc");
    expect(rules.find((r) => r.id === "lower")?.ok).toBe(true);
    expect(rules.find((r) => r.id === "upper")?.ok).toBe(false);
    expect(rules.find((r) => r.id === "digit")?.ok).toBe(false);
  });
});

describe("validatePasswordForLogin", () => {
  it("permite passwords legacy simples", () => {
    expect(validatePasswordForLogin("hincha123").ok).toBe(true);
  });

  it("rechaza vacía o demasiado larga", () => {
    expect(validatePasswordForLogin("").ok).toBe(false);
    expect(validatePasswordForLogin("a".repeat(73)).ok).toBe(false);
  });
});
