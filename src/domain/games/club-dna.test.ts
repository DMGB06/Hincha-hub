import { describe, expect, it } from "vitest";
import {
  isClubDnaCorrect,
  normalizeClubDnaAnswer,
  scoreClubDnaAnswer,
  toPublicClubDna,
  type ClubDnaPuzzle,
} from "@/domain/games/club-dna";

const puzzle: ClubDnaPuzzle = {
  id: "cd01",
  names: ["Messi", "Agüero", "Di María", "Neymar"],
  puzzleType: "who_out",
  answer: "Neymar",
  acceptedAliases: ["neymar jr", "Neymar Junior"],
};

describe("club dna", () => {
  it("normaliza acentos y mayúsculas", () => {
    expect(normalizeClubDnaAnswer("  Néymár  ")).toBe("neymar");
  });

  it("acepta aliases", () => {
    expect(isClubDnaCorrect(puzzle, "Neymar Junior")).toBe(true);
    expect(isClubDnaCorrect(puzzle, "Ronaldo")).toBe(false);
  });

  it("oculta respuesta en público", () => {
    expect(toPublicClubDna(puzzle)).not.toHaveProperty("answer");
  });

  it("puntúa como either-or", () => {
    expect(scoreClubDnaAnswer(puzzle, "Neymar", 0, 40).score).toBe(150);
    expect(scoreClubDnaAnswer(puzzle, "Messi", 0, 40).score).toBe(0);
  });
});
