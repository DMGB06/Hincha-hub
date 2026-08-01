// `next build` y `next dev` escriben en el mismo .next: correrlos a la vez
// corrompe el cache del dev server (ENOENT de _buildManifest.js.tmp.* y luego
// Internal Server Error en el navegador). Por eso el build se bloquea.
// CI y deploys no tienen nada en :3000, así que ahí no molesta.
import { isPortFree } from "./port-check.mjs";

if (!(await isPortFree(3000))) {
  if (process.env.HH_ALLOW_BUILD_WITH_DEV === "1") {
    console.warn(
      "\n⚠  :3000 ocupado y HH_ALLOW_BUILD_WITH_DEV=1: sigo, pero el dev puede romperse.\n",
    );
  } else {
    console.error(
      "\n✖ No puedo buildear: hay algo escuchando en :3000 (probablemente `npm run dev`).\n" +
        "  `next build` comparte la carpeta .next con el dev server y le corrompe el cache.\n\n" +
        "  Cerrá el dev y reintentá:\n" +
        "    npm run kill:dev\n" +
        "    npm run build\n\n" +
        "  Si el navegador ya quedó con Internal Server Error:\n" +
        "    npm run reset:next\n",
    );
    process.exit(1);
  }
}
