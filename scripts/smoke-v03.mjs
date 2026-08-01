/**
 * Smoke DoD v0.3 — perfil local, backfill, LB, borrado.
 * Requiere Next en SMOKE_BASE_URL (default :3000) y .env cargado.
 * node --env-file=.env scripts/smoke-v03.mjs
 */
const base =
  process.env.SMOKE_BASE_URL ??
  process.env.NEXT_PUBLIC_APP_URL ??
  "http://localhost:3000";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function json(res) {
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error(
      `Non-JSON ${res.status} ${res.url}: ${text.slice(0, 180)}`,
    );
  }
  const setCookie = res.headers.getSetCookie?.() ?? [];
  const cookieHeader =
    setCookie.map((c) => c.split(";")[0]).find((c) => c.startsWith("hh_guest=")) ||
    (res.headers.get("set-cookie") || "").split(";")[0] ||
    "";
  return { status: res.status, body, cookie: cookieHeader, setCookie };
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

function mergeCookie(prev, next) {
  if (!next) return prev;
  if (next.startsWith("hh_guest=")) {
    // maxAge=0 → cookie vacía / borrada
    if (next === "hh_guest=" || next.startsWith("hh_guest=;")) return "";
    return next;
  }
  return prev;
}

async function main() {
  console.log("== DoD smoke v0.3 ==");
  const alias = `Smk${Date.now().toString(36).slice(-8)}`.slice(0, 16);

  let r = await req("/api/guest/session", {
    method: "POST",
    body: { nick: "SmokeV03" },
  });
  assert(r.status === 200 && r.body.ok, "guest session");
  let cookie = r.cookie;
  assert(cookie.startsWith("hh_guest="), "cookie firmada");

  r = await req("/api/me", { cookie });
  assert(
    r.status === 404 && r.body.error?.code === "PROFILE_NOT_FOUND",
    "sin perfil al inicio",
  );

  r = await req("/api/profile", {
    method: "POST",
    cookie,
    body: { alias, password: "Hincha1!" },
  });
  assert(
    r.status === 400 && r.body.error?.code === "NO_RECOVERY_NOT_ACCEPTED",
    "exige aceptar legal + edad",
  );

  r = await req("/api/profile", {
    method: "POST",
    cookie,
    body: {
      alias,
      password: "Hincha1!",
      email: "no@pii.test",
      acceptLegal: true,
      ageConfirmed: true,
    },
  });
  assert(
    r.status === 400 && r.body.error?.code === "VALIDATION",
    "rechaza campos PII",
  );

  // Score sin perfil (debe quedar elegible para backfill)
  r = await req("/api/solo/practice/start", {
    method: "POST",
    cookie,
    body: { gameSlug: "trivia_speed" },
  });
  assert(r.body.ok && r.body.data?.sessionId, "start practice");
  const session = r.body.data;
  const answers = (session.items || []).map((item, i) => ({
    itemId: item.id,
    choiceIndex: i % 4,
  }));
  r = await req("/api/solo/submit", {
    method: "POST",
    cookie,
    body: { sessionId: session.sessionId, answers },
  });
  assert(r.body.ok, "submit practice guest");
  assert(r.body.data.showSaveCta === true, "CTA guardar si no hay perfil");
  assert(r.body.data.profileActive === false, "perfil inactivo al submit");
  const guestScore = r.body.data.score;

  r = await req("/api/profile", {
    method: "POST",
    cookie,
    body: {
      alias,
      password: "Hincha1!",
      acceptLegal: true,
      ageConfirmed: true,
    },
  });
  assert(r.status === 200 && r.body.ok, "crear cuenta");
  assert(r.body.data.alias === alias, "alias guardado");
  assert(
    (r.body.data.publishedScores ?? 0) >= 1,
    "backfill publica score previo",
  );

  r = await req("/api/me", { cookie });
  assert(r.body.ok && r.body.data.alias === alias, "GET /api/me");
  assert(
    Array.isArray(r.body.data.medals) &&
      r.body.data.medals.some((m) => m.medalKey === "first_publish"),
    "medalla first_publish",
  );

  r = await req("/api/me/history?limit=10", { cookie });
  assert(r.body.ok && r.body.data.length >= 1, "historial");

  r = await req("/api/leaderboards/trivia_speed?limit=50", { cookie });
  assert(r.body.ok, "leaderboard");
  const entry = (r.body.data || []).find((row) => row.alias === alias);
  assert(entry, "alias aparece en LB");
  assert(entry.bestScore === guestScore, "LB usa score backfilleado");

  r = await req("/api/profile", {
    method: "POST",
    cookie,
    body: {
      alias: `${alias}X`.slice(0, 16),
      password: "Hincha1!",
      acceptLegal: true,
      ageConfirmed: true,
    },
  });
  assert(
    r.status === 409 && r.body.error?.code === "PROFILE_ALREADY_EXISTS",
    "no duplica perfil",
  );

  r = await req("/api/solo/practice/start", {
    method: "POST",
    cookie,
    body: { gameSlug: "either_or" },
  });
  assert(r.body.ok, "practice con perfil");
  const session2 = r.body.data;
  const answers2 = (session2.items || []).map((item) => ({
    itemId: item.id,
    choice: "A",
  }));
  r = await req("/api/solo/submit", {
    method: "POST",
    cookie,
    body: { sessionId: session2.sessionId, answers: answers2 },
  });
  assert(r.body.ok, "submit con perfil");
  assert(r.body.data.showSaveCta === false, "sin CTA si hay perfil");
  assert(r.body.data.profileActive === true, "perfil activo en submit");
  assert(r.body.data.profileAlias === alias, "alias en submit");

  r = await req("/api/leaderboards/either_or?limit=50", { cookie });
  assert(
    (r.body.data || []).some((row) => row.alias === alias),
    "publica either_or en LB",
  );

  r = await req("/api/me", { method: "DELETE", cookie });
  assert(r.status === 200 && r.body.ok && r.body.data.deleted === true, "borrar");
  cookie = mergeCookie(cookie, r.cookie);

  r = await req("/api/leaderboards/trivia_speed?limit=50");
  assert(
    !(r.body.data || []).some((row) => row.alias === alias),
    "alias fuera del LB tras borrar",
  );

  // Tras borrar cookie, un request genera guest nuevo y puede activar otro perfil
  r = await req("/api/guest/session", {
    method: "POST",
    body: { nick: "SmokeV03b" },
  });
  assert(r.body.ok, "guest post-delete");
  cookie = mergeCookie(cookie, r.cookie) || r.cookie;
  const alias2 = `Sm2${Date.now().toString(36).slice(-8)}`.slice(0, 16);
  r = await req("/api/profile", {
    method: "POST",
    cookie,
    body: {
      alias: alias2,
      password: "Hincha2!",
      acceptLegal: true,
      ageConfirmed: true,
    },
  });
  assert(r.status === 200 && r.body.ok, "reactivar tras borrado + cookie nueva");

  // Login en “otro navegador” (cookie distinta) con usuario/contraseña
  r = await req("/api/guest/session", {
    method: "POST",
    body: { nick: "OtherDev" },
  });
  assert(r.body.ok, "guest otro dispositivo");
  let cookieOther = r.cookie;
  r = await req("/api/auth/login", {
    method: "POST",
    cookie: cookieOther,
    body: { alias: alias2, password: "Hincha2!" },
  });
  assert(r.status === 200 && r.body.ok, "login usuario/contraseña");
  cookieOther = mergeCookie(cookieOther, r.cookie) || cookieOther;
  r = await req("/api/me", { cookie: cookieOther });
  assert(r.body.ok && r.body.data.alias === alias2, "sesión tras login");

  // Limpieza del segundo perfil
  r = await req("/api/me", { method: "DELETE", cookie: cookieOther });
  assert(r.body.ok, "cleanup delete");

  console.log("DoD smoke v0.3 OK");
}

main().catch((err) => {
  console.error("DoD smoke v0.3 FAIL:", err.message);
  process.exit(1);
});
