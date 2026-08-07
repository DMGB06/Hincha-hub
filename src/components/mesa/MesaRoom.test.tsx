// @vitest-environment jsdom
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MesaRoom } from "./MesaRoom";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

type Listener = (ev: { data?: string }) => void;

const { FakePartySocket } = vi.hoisted(() => {
  class FakePartySocket {
    static instances: FakePartySocket[] = [];
    listeners: Record<string, Listener[]> = {};
    sent: string[] = [];
    retryCount = 0;
    closed = false;

    constructor(public opts: Record<string, unknown>) {
      FakePartySocket.instances.push(this);
    }
    addEventListener(type: string, cb: Listener) {
      (this.listeners[type] ??= []).push(cb);
    }
    removeEventListener() {}
    send(data: string) {
      this.sent.push(data);
    }
    close() {
      this.closed = true;
    }
    emit(type: string, ev: { data?: string } = {}) {
      for (const cb of this.listeners[type] ?? []) cb(ev);
    }
  }
  return { FakePartySocket };
});

vi.mock("partysocket", () => ({ default: FakePartySocket }));

function lastSocket() {
  return FakePartySocket.instances.at(-1)!;
}

function playingTriviaState() {
  return {
    roomId: "r1",
    code: "GOL-AAAA",
    phase: "playing",
    mode: "classic",
    impostorConfig: null,
    hostMemberId: "m1",
    maxPlayers: 8,
    selectedGame: "trivia_speed",
    countdownEndsAt: null,
    resultsEndsAt: null,
    roleRevealEndsAt: null,
    clueTurnEndsAt: null,
    discussionEndsAt: null,
    votingEndsAt: null,
    voteResultsEndsAt: null,
    finalGuessEndsAt: null,
    members: [
      {
        id: "m1",
        nick: "Yo",
        ready: true,
        connected: true,
        totalScore: 0,
        isHost: true,
        alive: true,
        isGhost: false,
      },
      {
        id: "m2",
        nick: "Otro",
        ready: true,
        connected: true,
        totalScore: 0,
        isHost: false,
        alive: true,
        isGhost: false,
      },
    ],
    lastResults: [],
    lastVoteResult: null,
    factionWinner: null,
    currentTurnMemberId: null,
    turnOrder: [],
    clues: [],
    clueRound: 0,
    secretWord: null,
    secretCategory: null,
    finalGuess: null,
    voteOptions: [],
    votedMemberIds: [],
    roundIndex: 1,
    round: {
      index: 1,
      gameSlug: "trivia_speed",
      endsAt: Date.now() + 30_000,
      startedAt: Date.now(),
      items: [
        {
          id: "i1",
          prompt: "¿Quién ganó el Mundial 2022?",
          choices: ["Brasil", "Argentina", "Francia", "Croacia"],
        },
      ],
      answeredMemberIds: [],
    },
    party: null,
    prendaEnabled: true,
    closedAt: null,
  };
}

describe("MesaRoom", () => {
  beforeEach(() => {
    FakePartySocket.instances = [];
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("submitRound no manda round.answer dos veces por doble click", async () => {
    render(
      <MesaRoom code="GOL-AAAA" memberId="m1" roomToken="t" partyHost="127.0.0.1:1999" />,
    );

    const socket = lastSocket();
    act(() => {
      socket.emit("open");
      socket.emit("message", {
        data: JSON.stringify({ type: "room:state", data: playingTriviaState() }),
      });
    });

    await screen.findByText("¿Quién ganó el Mundial 2022?");
    fireEvent.click(screen.getByRole("button", { name: "Argentina" }));

    const enviar = screen.getByRole("button", { name: "Enviar respuestas" });
    fireEvent.click(enviar);
    fireEvent.click(enviar);

    const roundAnswers = socket.sent.filter((m) =>
      (JSON.parse(m) as { type: string }).type === "round.answer",
    );
    expect(roundAnswers).toHaveLength(1);
  });

  it("no revienta con un mensaje WS que no es JSON válido", async () => {
    render(
      <MesaRoom code="GOL-AAAA" memberId="m1" roomToken="t" partyHost="127.0.0.1:1999" />,
    );
    const socket = lastSocket();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    act(() => {
      socket.emit("open");
      socket.emit("message", { data: "esto no es json{{{" });
      // Después de un mensaje corrupto, la sala tiene que seguir viva y
      // aceptar el próximo room:state normal.
      socket.emit("message", {
        data: JSON.stringify({ type: "room:state", data: playingTriviaState() }),
      });
    });

    await screen.findByText("¿Quién ganó el Mundial 2022?");
    expect(errorSpy).toHaveBeenCalled();
  });

  it("no revienta si room:state llega sin members (payload parcial)", async () => {
    render(
      <MesaRoom code="GOL-AAAA" memberId="m1" roomToken="t" partyHost="127.0.0.1:1999" />,
    );
    const socket = lastSocket();

    const malformed = { ...playingTriviaState() } as Record<string, unknown>;
    delete malformed.members;

    act(() => {
      socket.emit("open");
      socket.emit("message", {
        data: JSON.stringify({ type: "room:state", data: malformed }),
      });
    });

    // El payload inválido se ignora: seguimos en la pantalla de "Conectando…"
    // en vez de crashear el árbol de componentes.
    expect(await screen.findByText(/Conectando/)).toBeInTheDocument();
  });

  it("ofrece Reintentar cuando el WebSocket agota los reintentos tras haber conectado", async () => {
    render(
      <MesaRoom code="GOL-AAAA" memberId="m1" roomToken="t" partyHost="127.0.0.1:1999" />,
    );
    const socket = lastSocket();

    act(() => {
      socket.emit("open");
      socket.emit("message", {
        data: JSON.stringify({ type: "room:state", data: playingTriviaState() }),
      });
    });
    await screen.findByText("¿Quién ganó el Mundial 2022?");

    socket.retryCount = 8; // MESA_WS_MAX_RETRIES
    act(() => {
      socket.emit("close");
    });

    expect(
      await screen.findByRole("button", { name: "Reintentar" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/perdió la conexión/i)).toBeInTheDocument();
    });
  });
});
