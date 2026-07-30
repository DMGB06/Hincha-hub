/**
 * Smoke DoD v0.1 — no se ejecuta en CI; usa API local + Supabase.
 * node --env-file=.env scripts/smoke-v01.mjs
 */
const base =
  process.env.SMOKE_BASE_URL ??
  process.env.NEXT_PUBLIC_APP_URL ??
  "http://localhost:3000";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function json(res) {
  const body = await res.json();
  return { status: res.status, body, cookie: (res.headers.get("set-cookie") || "").split(";")[0] };
}

async function req(path, { method = "GET", cookie, body } = {}) {
  const headers = {};
  if (cookie) headers.cookie = cookie;
  if (body !== undefined) headers["content-type"] = "application/json";
  const res = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return json(res);
}

async function main() {
  console.log("== DoD smoke v0.1 ==");

  // Guest A
  let r = await req("/api/guest/session", {
    method: "POST",
    body: { nick: "DoDAlpha" },
  });
  assert(r.status === 200 && r.body.ok, "guest A session");
  const cookieA = r.cookie;
  assert(cookieA.startsWith("hh_guest="), "cookie firmada A");

  // Guest B
  r = await req("/api/guest/session", {
    method: "POST",
    body: { nick: "DoDBeta" },
  });
  assert(r.status === 200 && r.body.ok, "guest B session");
  const cookieB = r.cookie;

  // Catalog
  r = await req("/api/solo/catalog", { cookie: cookieA });
  const catalogSlugs = r.body.data.games.map((game) => game.slug);
  assert(
    catalogSlugs.includes("trivia_speed") && catalogSlugs.includes("either_or"),
    "catálogo conserva juegos v0.1",
  );

  // Nick inválido
  r = await req("/api/guest/nick", {
    method: "PATCH",
    cookie: cookieA,
    body: { nick: "ab" },
  });
  assert(r.status === 400 && r.body.error?.code === "NICK_INVALID", "nick inválido");

  // Daily igual para A y B
  const dailyA = await req("/api/solo/daily", { cookie: cookieA });
  const dailyB = await req("/api/solo/daily", { cookie: cookieB });
  assert(dailyA.body.ok && dailyB.body.ok, "daily info");
  assert(
    dailyA.body.data.challengeDate === dailyB.body.data.challengeDate &&
      dailyA.body.data.gameSlug === dailyB.body.data.gameSlug &&
      dailyA.body.data.seedHash === dailyB.body.data.seedHash,
    "daily idéntico entre clientes",
  );

  const startA = await req("/api/solo/daily/start", {
    method: "POST",
    cookie: cookieA,
  });
  const startB = await req("/api/solo/daily/start", {
    method: "POST",
    cookie: cookieB,
  });
  assert(startA.body.ok && startB.body.ok, "daily start");
  const idsA = startA.body.data.items.map((i) => i.id).join(",");
  const idsB = startB.body.data.items.map((i) => i.id).join(",");
  assert(idsA === idsB, "mismos ítems Daily en dos clientes");
  assert(
    !("correct" in startA.body.data.items[0]) &&
      !("correctIndex" in startA.body.data.items[0]),
    "no filtra respuestas al cliente",
  );

  // Practice trivia
  const practice = await req("/api/solo/practice/start", {
    method: "POST",
    cookie: cookieA,
    body: { gameSlug: "trivia_speed" },
  });
  assert(practice.body.ok && practice.body.data.items.length === 8, "practice trivia");

  // Answer inválida
  const bad = await req("/api/solo/submit", {
    method: "POST",
    cookie: cookieA,
    body: {
      sessionId: practice.body.data.sessionId,
      answers: [{ itemId: "no-existe", choiceIndex: 0 }],
    },
  });
  assert(bad.status === 400 && bad.body.error?.code === "VALIDATION", "answer inválida");

  // Submit OK
  const answers = practice.body.data.items.map((item) => ({
    itemId: item.id,
    choiceIndex: 0,
  }));
  const submitted = await req("/api/solo/submit", {
    method: "POST",
    cookie: cookieA,
    body: { sessionId: practice.body.data.sessionId, answers },
  });
  assert(submitted.body.ok, "submit practice");
  assert(submitted.body.data.breakdown.total === 8, "score sesión");
  assert(submitted.body.data.showSaveCta === true, "CTA Google visible");

  // Already submitted
  const again = await req("/api/solo/submit", {
    method: "POST",
    cookie: cookieA,
    body: { sessionId: practice.body.data.sessionId, answers },
  });
  assert(again.status === 409 && again.body.error?.code === "ALREADY_SUBMITTED", "ya enviada");

  // Practice either_or
  const either = await req("/api/solo/practice/start", {
    method: "POST",
    cookie: cookieB,
    body: { gameSlug: "either_or" },
  });
  assert(either.body.ok && either.body.data.items.length === 8, "practice either_or");
  const eitherAnswers = either.body.data.items.map((item) => ({
    itemId: item.id,
    choice: "A",
  }));
  const eitherSubmit = await req("/api/solo/submit", {
    method: "POST",
    cookie: cookieB,
    body: { sessionId: either.body.data.sessionId, answers: eitherAnswers },
  });
  assert(eitherSubmit.body.ok, "submit either_or");

  // Cleanup guests de prueba
  const { createClient } = await import("@supabase/supabase-js");
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } },
  );
  await db.from("guest_sessions").delete().in("nick", ["DoDAlpha", "DoDBeta"]);

  console.log("DoD smoke OK");
}

main().catch((err) => {
  console.error("DoD smoke FAIL:", err.message);
  process.exit(1);
});
