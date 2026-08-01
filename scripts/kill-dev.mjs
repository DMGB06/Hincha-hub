// Cierra Next (:3000) y PartyKit (:1999) del proyecto, para no dejar dos dev
// servers peleando por la misma carpeta .next.
import { execFileSync } from "node:child_process";
import { isPortFree } from "./port-check.mjs";

const PORTS = [
  [3000, "Next"],
  [1999, "PartyKit"],
];

function pidsOnPort(port) {
  let out = "";
  try {
    out = execFileSync("netstat", ["-ano"], { encoding: "utf8" });
  } catch {
    return [];
  }
  const pids = new Set();
  for (const line of out.split(/\r?\n/)) {
    if (!line.includes("LISTENING")) continue;
    if (!new RegExp(`:${port}\\s`).test(line)) continue;
    const pid = line.trim().split(/\s+/).pop();
    if (pid && pid !== "0") pids.add(pid);
  }
  return [...pids];
}

function kill(pid) {
  try {
    execFileSync("taskkill", ["/PID", pid, "/T", "/F"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

let killed = 0;
for (const [port, label] of PORTS) {
  for (const pid of pidsOnPort(port)) {
    if (kill(pid)) {
      killed++;
      console.log(`✔ Cerrado ${label} :${port} (pid ${pid})`);
    }
  }
}

await new Promise((r) => setTimeout(r, 1000));

for (const [port, label] of PORTS) {
  if (!(await isPortFree(port))) {
    console.warn(`⚠ :${port} (${label}) sigue ocupado. Revisá manualmente.`);
  }
}

console.log(killed ? "Dev cerrado." : "No había nada corriendo en :3000 / :1999.");
