// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Skeleton, SkeletonRegion } from "./Skeleton";

describe("SkeletonRegion", () => {
  it("anuncia el estado de carga a lectores de pantalla", () => {
    render(
      <SkeletonRegion label="Cargando ranking…">
        <Skeleton className="h-4 w-20" />
      </SkeletonRegion>,
    );

    const region = screen.getByRole("status");
    expect(region).toHaveAttribute("aria-busy", "true");
    expect(region).toHaveTextContent("Cargando ranking…");
  });

  it("anuncia una sola vez aunque haya varios Skeleton adentro", () => {
    render(
      <SkeletonRegion label="Cargando…">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-20" />
      </SkeletonRegion>,
    );

    expect(screen.getAllByRole("status")).toHaveLength(1);
  });
});
