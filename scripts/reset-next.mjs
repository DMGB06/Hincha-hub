// Arregla el "Internal Server Error" que deja un .next corrupto (cuando dev y
// build escribieron a la vez): cierra los dev servers y borra el cache.
import { rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";

execFileSync(process.execPath, ["scripts/kill-dev.mjs"], { stdio: "inherit" });

await rm(".next", { recursive: true, force: true });
console.log("✔ .next borrado. Levantá de nuevo con: npm run dev");
