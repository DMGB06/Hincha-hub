// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ImpostorFinalGuess } from "./ImpostorFinalGuess";

describe("ImpostorFinalGuess", () => {
  it("manda el guess una sola vez aunque se confirme el submit varias veces seguidas", async () => {
    const user = userEvent.setup();
    const onGuess = vi.fn();
    render(
      <ImpostorFinalGuess
        endsAt={Date.now() + 20_000}
        now={Date.now()}
        isImpostor
        onGuess={onGuess}
      />,
    );

    const input = screen.getByPlaceholderText("¿Cuál era la palabra?");
    await user.type(input, "banana");

    const button = screen.getByRole("button", { name: "Adivinar" });
    await user.click(button);
    // Doble click / doble Enter tras el primer submit: no debería mandar
    // un segundo guess ni permitir tocar el input de nuevo.
    await user.click(button);

    expect(onGuess).toHaveBeenCalledTimes(1);
    expect(onGuess).toHaveBeenCalledWith("banana");
    expect(input).toBeDisabled();
    expect(screen.getByRole("button", { name: "Enviado…" })).toBeDisabled();
  });

  it("no manda nada si el campo está vacío", async () => {
    const user = userEvent.setup();
    const onGuess = vi.fn();
    render(
      <ImpostorFinalGuess
        endsAt={Date.now() + 20_000}
        now={Date.now()}
        isImpostor
        onGuess={onGuess}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Adivinar" }));

    expect(onGuess).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Adivinar" })).toBeEnabled();
  });

  it("muestra el mensaje de espera cuando no es el impostor", () => {
    render(
      <ImpostorFinalGuess
        endsAt={Date.now() + 20_000}
        now={Date.now()}
        isImpostor={false}
        onGuess={vi.fn()}
      />,
    );

    expect(
      screen.getByText("El Impostor intenta adivinar la palabra…"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
