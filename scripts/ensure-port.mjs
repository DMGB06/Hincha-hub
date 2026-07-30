import { busyPortMessage, isPortFree } from "./port-check.mjs";

const port = Number(process.argv[2]);
const label = process.argv[3] || String(port);

if (!Number.isInteger(port) || port < 1) {
  console.error("Uso: node scripts/ensure-port.mjs <puerto> [nombre]");
  process.exit(1);
}

if (await isPortFree(port)) {
  process.exit(0);
}

console.error(busyPortMessage(port, label));
process.exit(1);
