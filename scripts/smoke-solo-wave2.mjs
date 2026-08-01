/**
 * Smoke test v0.6 wave 2 — mas_menos, memoria_flash, quien_soy vía API.
 * Requiere el dev server corriendo en localhost:3000.
 * Uso: node scripts/smoke-solo-wave2.mjs
 */
const BASE = process.env.SMOKE_BASE ?? "http://localhost:3000";
let cookie = "";

async function req(path, init = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
      ...(init.headers ?? {}),
    },
  });
  const setCookie = res.headers.get("set-cookie");
  if (setCookie) cookie = setCookie.split(";")[0];
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`${path} -> ${res.status}: ${JSON.stringify(json)}`);
  }
  return json.data ?? json;
}

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERT: ${msg}`);
}

const boot = await req("/api/solo/bootstrap", {
  method: "POST",
  body: JSON.stringify({ nick: "SmokeW2" }),
});
const slugs = boot.games.map((g) => g.slug);
console.log("catálogo:", slugs.join(", "));
for (const s of ["mas_menos", "memoria_flash", "quien_soy"]) {
  assert(slugs.includes(s), `falta ${s} en catálogo`);
}

// ---- Más o Menos ----
{
  const start = await req("/api/solo/practice/start", {
    method: "POST",
    body: JSON.stringify({ gameSlug: "mas_menos" }),
  });
  assert(start.items.length === 3, "mas_menos: 3 ítems");
  for (const it of start.items) {
    assert(typeof it.min === "number" && typeof it.max === "number", "rango");
    assert(!("value" in it), "mas_menos: no debe filtrar value");
  }
  const answers = start.items.map((it) => ({
    itemId: it.id,
    value: Math.round((it.min + it.max) / 2),
  }));
  const result = await req("/api/solo/submit", {
    method: "POST",
    body: JSON.stringify({ sessionId: start.sessionId, answers }),
  });
  console.log("mas_menos OK ->", JSON.stringify(result.result ?? result));
}

// ---- Memoria Flash ----
{
  const start = await req("/api/solo/practice/start", {
    method: "POST",
    body: JSON.stringify({ gameSlug: "memoria_flash" }),
  });
  assert(start.items.length === 3, "memoria: 3 ítems");
  for (const it of start.items) {
    assert(it.grid.length === 5 && it.shown.length === 4, "memoria: grilla 5 / lista 4");
    assert(!("intruderIndex" in it), "memoria: no debe filtrar intruderIndex");
    const intruder = it.grid.find((g) => !it.shown.includes(g));
    assert(intruder, "memoria: intruso presente en grilla");
  }
  // Responder con el índice del intruso (lo deducimos de shown, como haría un jugador perfecto).
  const answers = start.items.map((it) => ({
    itemId: it.id,
    choiceIndex: it.grid.findIndex((g) => !it.shown.includes(g)),
  }));
  const result = await req("/api/solo/submit", {
    method: "POST",
    body: JSON.stringify({ sessionId: start.sessionId, answers }),
  });
  const r = result.result ?? result;
  const correct = r.breakdown?.correct ?? r.correct;
  assert(correct === 3, `memoria: esperaba 3 correctas, hubo ${correct}`);
  console.log("memoria_flash OK ->", JSON.stringify(r));
}

// ---- ¿Quién Soy? ----
{
  const start = await req("/api/solo/practice/start", {
    method: "POST",
    body: JSON.stringify({ gameSlug: "quien_soy" }),
  });
  assert(start.items.length === 4, "quien_soy: 4 ítems");
  for (const it of start.items) {
    assert(it.clues.length === 3 && it.choices.length === 4, "quien_soy: 3 pistas / 4 opciones");
    assert(!("correctIndex" in it), "quien_soy: no debe filtrar correctIndex");
  }
  const answers = start.items.map((it) => ({
    itemId: it.id,
    choiceIndex: 0,
    cluesUsed: 2,
  }));
  const result = await req("/api/solo/submit", {
    method: "POST",
    body: JSON.stringify({ sessionId: start.sessionId, answers }),
  });
  console.log("quien_soy OK ->", JSON.stringify(result.result ?? result));
}

console.log("\nSMOKE WAVE 2: TODO OK");
