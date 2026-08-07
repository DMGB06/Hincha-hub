import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// Vitest no setea esto solo (a diferencia de algunos presets de Jest) — sin
// esto, React tira "not configured to support act(...)" en cada update
// envuelto en act() manual.
declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// Sin test.globals:true, @testing-library/react no puede auto-registrar su
// cleanup vía un afterEach global — lo hacemos explícito acá para que cada
// test de componente arranque con un DOM limpio.
afterEach(() => {
  cleanup();
});
