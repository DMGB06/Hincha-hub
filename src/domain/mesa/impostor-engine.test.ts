import { describe, expect, it } from "vitest";
import {
  createEmptyRoom,
  privatePayloadForMember,
  publicRoomState,
  reduce,
  roleForMember,
} from "@/domain/mesa/engine";

function impostorRoomThree() {
  let s = createEmptyRoom({ roomId: "r1", code: "GOL-IMPO" });
  s = reduce(s, {
    type: "join",
    memberId: "m1",
    guestId: "g1",
    nick: "Host",
    now: 1,
  }).state;
  s = reduce(s, {
    type: "join",
    memberId: "m2",
    guestId: "g2",
    nick: "Dos",
    now: 2,
  }).state;
  s = reduce(s, {
    type: "join",
    memberId: "m3",
    guestId: "g3",
    nick: "Tres",
    now: 3,
  }).state;
  s = reduce(s, {
    type: "set_mode",
    memberId: "m1",
    mode: "impostor",
    clueChannel: "typed",
    now: 4,
  }).state;
  s = reduce(s, {
    type: "start_impostor",
    memberId: "m1",
    impostorMemberId: "m2",
    secretWord: { id: "w1", word: "Messi", category: "jugador" },
    turnOrder: ["m1", "m2", "m3"],
    now: 5,
  }).state;
  return s;
}

describe("impostor engine", () => {
  it("exige 3 jugadores para activar", () => {
    let s = createEmptyRoom({ roomId: "r1", code: "GOL-AAA1" });
    s = reduce(s, {
      type: "join",
      memberId: "m1",
      guestId: "g1",
      nick: "Host",
      now: 1,
    }).state;
    s = reduce(s, {
      type: "join",
      memberId: "m2",
      guestId: "g2",
      nick: "Dos",
      now: 2,
    }).state;
    expect(() =>
      reduce(s, {
        type: "set_mode",
        memberId: "m1",
        mode: "impostor",
        now: 3,
      }),
    ).toThrowError(/3 jugadores/i);
  });

  it("no filtra palabra ni impostor en estado público", () => {
    const s = impostorRoomThree();
    const pub = publicRoomState(s) as unknown as Record<string, unknown>;
    expect(pub.impostorMemberId).toBeUndefined();
    expect(pub.secretWord).toBeNull();
    expect(JSON.stringify(pub)).not.toContain("Messi");
    expect(roleForMember(s, "m2")).toBe("impostor");
    expect(privatePayloadForMember(s, "m1")?.word).toBe("Messi");
    expect(privatePayloadForMember(s, "m2")?.word).toBeUndefined();
    expect(privatePayloadForMember(s, "m2")?.category).toBe("jugador");
  });

  it("sin_pista oculta la categoría al impostor pero no al resto", () => {
    let s = createEmptyRoom({ roomId: "r1", code: "GOL-SINP" });
    for (const [id, nick] of [
      ["m1", "Host"],
      ["m2", "Dos"],
      ["m3", "Tres"],
    ] as const) {
      s = reduce(s, {
        type: "join",
        memberId: id,
        guestId: `g-${id}`,
        nick,
        now: 1,
      }).state;
    }
    s = reduce(s, {
      type: "set_mode",
      memberId: "m1",
      mode: "impostor",
      clueChannel: "typed",
      hintMode: "sin_pista",
      now: 4,
    }).state;
    s = reduce(s, {
      type: "start_impostor",
      memberId: "m1",
      impostorMemberId: "m2",
      secretWord: { id: "w1", word: "Messi", category: "jugador" },
      turnOrder: ["m1", "m2", "m3"],
      now: 5,
    }).state;
    expect(privatePayloadForMember(s, "m2")?.category).toBeNull();
    expect(privatePayloadForMember(s, "m1")?.category).toBe("jugador");
    expect(privatePayloadForMember(s, "m1")?.word).toBe("Messi");
    const pub = publicRoomState(s);
    expect(pub.impostorConfig?.hintMode).toBe("sin_pista");
  });

  it("expone turno actual sin filtrar secretos", () => {
    let s = impostorRoomThree();
    s = reduce(s, { type: "tick", now: s.roleRevealEndsAt! }).state;
    const pub = publicRoomState(s);
    expect(pub.phase).toBe("clue_turns");
    expect(pub.currentTurnIndex).toBe(0);
    expect(pub.currentTurnMemberId).toBe(s.turnOrder[0]);
    expect(pub.secretWord).toBeNull();
  });

  it("pistas escritas por turno y discusión", () => {
    let s = impostorRoomThree();
    s = reduce(s, { type: "tick", now: s.roleRevealEndsAt! }).state;
    expect(s.phase).toBe("clue_turns");
    expect(s.turnOrder[0]).toBe("m1");
    s = reduce(s, {
      type: "submit_clue",
      memberId: "m1",
      text: "GOAT",
      now: s.clueTurnEndsAt! - 10,
    }).state;
    expect(s.currentTurnIndex).toBe(1);
    s = reduce(s, {
      type: "submit_clue",
      memberId: "m2",
      text: "Argentina",
      now: s.clueTurnEndsAt! - 10,
    }).state;
    s = reduce(s, {
      type: "submit_clue",
      memberId: "m3",
      text: "Barcelona",
      now: s.clueTurnEndsAt! - 10,
    }).state;
    expect(s.phase).toBe("discussion");
    expect(s.clues).toHaveLength(3);
  });

  it("expulsar impostor abre final_guess; guess incorrecto ⇒ crew", () => {
    let s = impostorRoomThree();
    s = reduce(s, { type: "tick", now: s.roleRevealEndsAt! }).state;
    // Fast-forward clues via timeouts
    for (let i = 0; i < 3; i++) {
      s = reduce(s, { type: "timeout", now: s.clueTurnEndsAt! }).state;
    }
    expect(s.phase).toBe("discussion");
    s = reduce(s, { type: "tick", now: s.discussionEndsAt! }).state;
    expect(s.phase).toBe("voting");
    s = reduce(s, {
      type: "vote",
      memberId: "m1",
      target: "m2",
      now: s.votingEndsAt! - 100,
    }).state;
    s = reduce(s, {
      type: "vote",
      memberId: "m3",
      target: "m2",
      now: s.votingEndsAt! - 50,
    }).state;
    const ended = reduce(s, {
      type: "vote",
      memberId: "m2",
      target: "SKIP",
      now: s.votingEndsAt! - 10,
    });
    expect(ended.state.phase).toBe("final_guess");
    expect(ended.state.lastVoteResult?.ejectedWasImpostor).toBe(true);

    const finish = reduce(ended.state, {
      type: "final_guess",
      memberId: "m2",
      guess: "Ronaldo",
      now: ended.state.finalGuessEndsAt! - 10,
    });
    expect(finish.state.factionWinner).toBe("crew");
    expect(finish.state.phase).toBe("finished");
    expect(publicRoomState(finish.state).secretWord).toBe("Messi");
  });

  it("expulsar inocente y llegar a 1v1 gana impostor", () => {
    let s = impostorRoomThree();
    s = reduce(s, { type: "tick", now: s.roleRevealEndsAt! }).state;
    for (let i = 0; i < 3; i++) {
      s = reduce(s, { type: "timeout", now: s.clueTurnEndsAt! }).state;
    }
    s = reduce(s, { type: "tick", now: s.discussionEndsAt! }).state;
    // Vote out m3 (crew)
    s = reduce(s, {
      type: "vote",
      memberId: "m1",
      target: "m3",
      now: s.votingEndsAt! - 100,
    }).state;
    s = reduce(s, {
      type: "vote",
      memberId: "m2",
      target: "m3",
      now: s.votingEndsAt! - 50,
    }).state;
    const after = reduce(s, {
      type: "vote",
      memberId: "m3",
      target: "SKIP",
      now: s.votingEndsAt! - 10,
    });
    // 2 living left (m1 crew, m2 impostor) → parity → impostor wins
    expect(after.state.factionWinner).toBe("impostor");
    expect(after.state.phase).toBe("finished");
  });

  it("fantasma no puede votar", () => {
    let s = impostorRoomThree();
    s = {
      ...s,
      members: s.members.map((m) =>
        m.id === "m3" ? { ...m, alive: false, isGhost: true } : m,
      ),
      phase: "voting",
      votingEndsAt: 1000,
      votes: {},
    };
    expect(() =>
      reduce(s, { type: "vote", memberId: "m3", target: "m1", now: 500 }),
    ).toThrowError(/fantasmas/i);
  });

  it("guess correcto del impostor gana", () => {
    let s = impostorRoomThree();
    s = {
      ...s,
      phase: "final_guess",
      finalGuessEndsAt: 10_000,
      impostorMemberId: "m2",
    };
    const finish = reduce(s, {
      type: "final_guess",
      memberId: "m2",
      guess: "messi",
      now: 5000,
    });
    expect(finish.state.factionWinner).toBe("impostor");
  });
});
