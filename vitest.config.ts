import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    // Los tests de componentes activan jsdom por archivo con el pragma
    // "// @vitest-environment jsdom" — el resto (dominio/server) sigue en
    // node, que es más rápido y es todo lo que necesitan.
    environment: "node",
    setupFiles: ["src/test/setup-dom.ts"],
    include: [
      "src/**/*.test.ts",
      "src/**/*.test.tsx",
      "party/**/*.test.ts",
    ],
    clearMocks: true,
    restoreMocks: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "server-only": path.resolve(__dirname, "./src/test/server-only-stub.ts"),
    },
  },
});
