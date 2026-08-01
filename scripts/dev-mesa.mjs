/**
 * Dev completo (`npm run dev`): Next (:3000) + PartyKit (:1999).
 * Cubre Solo, mesas, Impostor y el resto. Falla si los puertos están
 * ocupados (evita el salto silencioso a 3001/3002 que rompe mesas).
 */
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { busyPortMessage, isPortFree } from "./port-check.mjs";

function run(command, args) {
  return spawn(command, args, {
    stdio: "inherit",
    shell: true,
    env: process.env,
  });
}

async function main() {
  for (const [port, label] of [
    [3000, "Next"],
    [1999, "PartyKit"],
  ]) {
    if (!(await isPortFree(port))) {
      console.error(busyPortMessage(port, label));
      process.exit(1);
    }
  }

  console.log("→ Next :3000 + PartyKit :1999\n");

  const next = run("npx", ["next", "dev", "--turbopack", "-p", "3000"]);
  const party = run("npx", ["partykit", "dev"]);

  const stop = () => {
    next.kill("SIGTERM");
    party.kill("SIGTERM");
  };

  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);

  next.on("exit", (code) => {
    party.kill("SIGTERM");
    process.exit(code ?? 1);
  });
  party.on("exit", (code) => {
    next.kill("SIGTERM");
    process.exit(code ?? 1);
  });

  // Warm rutas mesa tras arranque (dev compile) para que el 1er create no se sienta lento.
  await sleep(4_000);
  for (const path of ["/mesa", "/mesa/unirse", "/api/solo/catalog"]) {
    try {
      await fetch(`http://127.0.0.1:3000${path}`);
    } catch {
      // el server puede seguir bootstrapping; no es fatal
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
