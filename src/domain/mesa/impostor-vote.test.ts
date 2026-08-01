import { describe, expect, it } from "vitest";
import {
  allLivingVoted,
  resolveImpostorVotes,
} from "@/domain/mesa/impostor-vote";

describe("impostor-vote", () => {
  it("mayoría expulsa", () => {
    expect(
      resolveImpostorVotes(
        { a: "c", b: "c", c: "SKIP" },
        ["a", "b", "c"],
      ),
    ).toEqual({ ejectedMemberId: "c", reason: "majority" });
  });

  it("empate y skip", () => {
    expect(
      resolveImpostorVotes({ a: "b", b: "a" }, ["a", "b"]),
    ).toEqual({ ejectedMemberId: null, reason: "tie" });
    expect(
      resolveImpostorVotes({ a: "SKIP", b: "SKIP" }, ["a", "b"]),
    ).toEqual({ ejectedMemberId: null, reason: "skip" });
  });

  it("allLivingVoted", () => {
    expect(allLivingVoted({ a: "SKIP" }, ["a", "b"])).toBe(false);
    expect(allLivingVoted({ a: "SKIP", b: "a" }, ["a", "b"])).toBe(true);
  });
});
