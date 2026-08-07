/**
 * Fail CI if service-role secret identifiers appear in client-reachable paths.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const roots = ["src/app", "src/components", "src/lib", "src/domain", "src/hooks"];
const forbidden = [
  /SUPABASE_SERVICE_ROLE_KEY/,
  /service_role/,
  /INTERNAL_API_SECRET/,
  /GUEST_COOKIE_SECRET/,
  /ROOM_TOKEN_SECRET/,
];

// Allow server-only modules under src/app/api and explicit server dirs elsewhere.
function isServerPath(filePath) {
  const norm = filePath.replace(/\\/g, "/");
  return (
    norm.includes("/api/") ||
    norm.includes("src/server/") ||
    /route\.(ts|tsx|js)$/.test(norm)
  );
}

function walk(dir, out = []) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const name of entries) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, out);
    else if (/\.(ts|tsx|js|jsx|mjs)$/.test(name)) out.push(full);
  }
  return out;
}

const offenders = [];
for (const r of roots) {
  for (const file of walk(join(root, r))) {
    if (isServerPath(file)) continue;
    const text = readFileSync(file, "utf8");
    for (const re of forbidden) {
      if (re.test(text)) {
        offenders.push(`${relative(root, file)} matches ${re}`);
      }
    }
  }
}

if (offenders.length) {
  console.error("[hh] Secret pattern leaked into client paths:");
  for (const o of offenders) console.error(" -", o);
  process.exit(1);
}
console.log("[hh] ci-guard-secrets OK");
