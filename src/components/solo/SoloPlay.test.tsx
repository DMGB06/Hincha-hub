// @vitest-environment jsdom
import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SoloPlay } from "./SoloPlay";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

function jsonResponse(data: unknown) {
  return Promise.resolve({
    json: () => Promise.resolve({ ok: true, data }),
  } as Response);
}

describe("SoloPlay — doble-tap no salta preguntas", () => {
  const originalFetch = global.fetch;
  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("un doble click sincrónico en 'Confirmar' (mas_menos) solo avanza una pregunta", async () => {
    const session = {
      sessionId: "s1",
      gameSlug: "mas_menos",
      endsAt: new Date(Date.now() + 60_000).toISOString(),
      items: [
        { id: "i1", prompt: "Pregunta UNO", min: 0, max: 100 },
        { id: "i2", prompt: "Pregunta DOS", min: 0, max: 100 },
      ],
    };

    global.fetch = vi.fn((url: unknown) => {
      const href = String(url);
      if (href.includes("/api/solo/practice/start")) {
        return jsonResponse(session);
      }
      throw new Error(`fetch inesperado en el test: ${href}`);
    }) as unknown as typeof fetch;

    const user = userEvent.setup();
    render(<SoloPlay mode="practice" gameSlug="mas_menos" />);

    await user.click(await screen.findByRole("button", { name: "¡Jugar!" }));
    await screen.findByText("Pregunta UNO");

    const confirmar = screen.getByRole("button", { name: "Confirmar" });
    // Dos clicks en la misma pregunta ANTES de que React llegue a
    // re-renderizar: los meto en el mismo act() para que ninguno de los dos
    // vea el estado ya actualizado por el otro — así es como un doble-tap
    // real dispara pushAnswer() dos veces con el mismo `index` en el
    // closure. Si hiciera fireEvent.click() por separado, cada uno haría su
    // propio commit intermedio y el segundo click caería en un botón ya
    // desmontado (falso positivo: pasaría igual sin el guard).
    act(() => {
      fireEvent.click(confirmar);
      fireEvent.click(confirmar);
    });

    await waitFor(() => {
      expect(screen.getByText("Pregunta DOS")).toBeInTheDocument();
    });
    expect(screen.queryByText("Pregunta UNO")).not.toBeInTheDocument();
    expect(screen.getByText("2/2")).toBeInTheDocument();

    // Nunca debería haber intentado enviar (solo respondió 1 de 2 preguntas).
    expect(global.fetch).not.toHaveBeenCalledWith(
      expect.stringContaining("/api/solo/submit"),
      expect.anything(),
    );
  });
});
