// `next build` y `next dev` escriben en el mismo .next: correrlos a la vez
// corrompe el cache del dev server (ENOENT de _buildManifest.js.tmp.*).
// Avisa, pero nunca bloquea el build (CI y deploys no tienen nada en :3000).
import { isPortFree } from "./port-check.mjs";

if (!(await isPortFree(3000))) {
  console.warn(
    "\n⚠  Hay algo escuchando en :3000 (probablemente `npm run dev`).\n" +
      "   `next build` comparte la carpeta .next con el dev server y puede\n" +
      "   romperle el cache. Cerrá el dev antes de buildear.\n",
  );
}
