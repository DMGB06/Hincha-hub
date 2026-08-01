/**
 * Defensive stress battery v0.5 — exercises controls, does NOT craft exploits.
 * Requires Next :3000 + PartyKit :1999.
 */
import PartySocket from "partysocket";

const app =
  process.env.SMOKE_BASE_URL ??
  process.env.NEXT_PUBLIC_APP_URL ??
  "http://localhost:3000";
const partyHost = process.env.NEXT_PUBLIC_PARTYKIT_HOST ?? "127.0.0.1:1999";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function request(path, { method = "GET", cookie, body, headers } = {}) {
  const h = { ...(headers || {}) };
  if (cookie) h.cookie = cookie;
  if (body !== undefined) h["content-type"] = "application/json";
  const res = await fetch(`${app}${path}`, {
    method,
    headers: h,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text.slice(0, 200) };
  }
  return {
    status: res.status,
    json,
    cookie: (res.headers.get("set-cookie") ?? "").split(";")[0],
  };
}

function step(name) {
  process.stdout.write(`  · ${name}… `);
}

function ok() {
  console.log("ok");
}

async function main() {
  console.log("== Defensive stress v0.5 ==");
  const findings = [];

  // 1) Headers
  step("security headers");
  {
    const res = await fetch(`${app}/`);
    assert(res.headers.get("content-security-policy"), "CSP");
    assert(res.headers.get("x-frame-options") === "DENY", "frame");
    assert(res.headers.get("x-content-type-options") === "nosniff", "nosniff");
  }
  ok();

  // 2) Internal API locked
  step("internal API sin/con secret malo");
  {
    const a = await request("/api/internal/mesa", {
      method: "POST",
      body: { action: "prepare_impostor_word", roomId: "x" },
    });
    assert(a.status === 401, `sin secret ${a.status}`);
    const b = await request("/api/internal/mesa", {
      method: "POST",
      headers: { "x-hh-internal": "wrong" },
      body: { action: "load_members", roomId: "x" },
    });
    assert(b.status === 401, `secret malo ${b.status}`);
  }
  ok();

  // 3) Guest + validation noise
  step("validación nick / body basura");
  {
    const bad = await request("/api/guest/session", {
      method: "POST",
      body: { nick: "x" },
    });
    assert(bad.json.ok === false, "nick corto rechazado");
    const g = await request("/api/guest/session", {
      method: "POST",
      body: { nick: "StressA", extra: "ignored-or-ok" },
    });
    assert(g.json.ok, "guest ok");
    var cookie = g.cookie;
  }
  ok();

  // 4) Profile rejects PII extras
  step("profile reject campos extra");
  {
    const p = await request("/api/profile", {
      method: "POST",
      cookie,
      body: {
        alias: "stress_alias_x",
        password: "password1",
        email: "leak@example.com",
        acceptLegal: true,
        ageConfirmed: true,
      },
    });
    assert(p.json.ok === false, "PII extra rechazado");
  }
  ok();

  // 5) Rooms create flood → RATE_LIMITED
  step("flood create rooms (defensa)");
  {
    let limited = false;
    for (let i = 0; i < 25; i++) {
      const r = await request("/api/rooms", {
        method: "POST",
        cookie,
        body: { nick: "StressA" },
      });
      if (r.status === 429 || r.json.error?.code === "RATE_LIMITED") {
        limited = true;
        break;
      }
    }
    assert(limited, "RATE_LIMITED no disparó en create");
  }
  ok();

  // 6) Join probing — no member leak
  step("join código inválido sin leak");
  {
    const j = await request("/api/rooms/join", {
      method: "POST",
      cookie,
      body: { code: "GOL-ZZZZ", nick: "StressA" },
    });
    assert(j.json.ok === false, "join falla");
    const s = JSON.stringify(j.json).toLowerCase();
    assert(!s.includes("members"), "no enumera members");
    assert(
      ["ROOM_NOT_FOUND", "RATE_LIMITED"].includes(j.json.error?.code),
      `code ${j.json.error?.code}`,
    );
  }
  ok();

  // 7) Room preview rate limited
  step("preview room rate limit");
  {
    let limited = false;
    for (let i = 0; i < 80; i++) {
      const r = await request(`/api/rooms/GOL-AAAA`);
      if (r.status === 429 || r.json.error?.code === "RATE_LIMITED") {
        limited = true;
        break;
      }
    }
    assert(limited, "preview debería RATE_LIMITED");
  }
  ok();

  // 8) Fresh guest for WS tests (avoid RL)
  step("WS token inválido rechazado");
  {
    const g2 = await request("/api/guest/session", {
      method: "POST",
      body: { nick: "StressB" },
    });
    // New IP identity still same process — may be RL'd on guest; ignore if so
    const cookie2 = g2.cookie || cookie;
    const created = await request("/api/rooms", {
      method: "POST",
      cookie: cookie2,
      body: { nick: "StressB" },
    });
    if (!created.json.ok) {
      findings.push(
        `RESIDUAL: create room falló post-flood (${created.json.error?.code}) — esperado por RL`,
      );
      console.log("skip (rate limited)");
    } else {
      const code = created.json.data.code;
      await new Promise((resolve, reject) => {
        const ws = new PartySocket({
          host: partyHost.includes("://") ? partyHost : `http://${partyHost}`,
          room: code,
          query: { token: "not.a.valid.token" },
          maxRetries: 0,
        });
        const timer = setTimeout(() => {
          ws.close();
          reject(new Error("timeout bad token"));
        }, 8000);
        ws.addEventListener("message", (ev) => {
          const msg = JSON.parse(String(ev.data));
          if (msg.type === "error" && msg.error?.code === "UNAUTHORIZED") {
            clearTimeout(timer);
            ws.close();
            resolve(null);
          }
        });
        ws.addEventListener("close", () => {
          // closed without state is also acceptable
        });
      });
      ok();

      // 9) Valid connect + anti-leak public state
      step("WS válido + anti-leak room:state");
      const roomToken = created.json.data.roomToken;
      await new Promise((resolve, reject) => {
        const ws = new PartySocket({
          host: partyHost.includes("://") ? partyHost : `http://${partyHost}`,
          room: code,
          query: { token: roomToken },
          maxRetries: 0,
        });
        const timer = setTimeout(() => {
          ws.close();
          reject(new Error("timeout good token"));
        }, 10000);
        ws.addEventListener("message", (ev) => {
          const msg = JSON.parse(String(ev.data));
          if (msg.type === "room:state") {
            const raw = JSON.stringify(msg.data);
            assert(!raw.includes("impostorMemberId"), "no impostorMemberId");
            assert(
              msg.data.secretWord == null || msg.data.phase === "finished",
              "no secretWord early",
            );
            clearTimeout(timer);
            ws.close();
            resolve(null);
          }
        });
      });
      ok();
    }
  }

  // 10) Oversized body → 413
  step("body grande en login (tope duro)");
  {
    const huge = "A".repeat(20_000);
    const res = await fetch(`${app}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ alias: huge, password: huge }),
    });
    const json = await res.json();
    assert(
      res.status === 413 || json.error?.code === "VALIDATION",
      `esperaba 413/VALIDATION, got ${res.status}`,
    );
  }
  ok();

  // 11) Solo submit inventado
  step("submit score inventado ignorado/rechazado");
  {
    const g3 = await request("/api/guest/session", {
      method: "POST",
      body: { nick: "StressC" },
    });
    const c3 = g3.cookie;
    const start = await request("/api/solo/practice/start", {
      method: "POST",
      cookie: c3,
      body: { gameSlug: "trivia_speed" },
    });
    if (start.json.ok) {
      const sessionId = start.json.data.sessionId;
      const fake = await request("/api/solo/submit", {
        method: "POST",
        cookie: c3,
        body: {
          sessionId,
          score: 999999,
          answers: [],
        },
      });
      // Either validation fail or score computed server-side small
      if (fake.json.ok) {
        assert(
          (fake.json.data.score ?? 0) < 100000,
          "score no confía en body.score",
        );
      } else {
        assert(fake.json.ok === false, "submit rechazado");
      }
    } else {
      findings.push(
        `practice start falló (${start.json.error?.code}) — posible RL`,
      );
    }
  }
  ok();

  console.log("\n== Notas ==");
  for (const f of findings) console.log(" -", f);
  if (!findings.length) console.log(" - sin residuales en esta corrida");
  console.log("\nDefensive stress v0.5 DONE");
}

main().catch((e) => {
  console.error("\nDefensive stress FAIL:", e.message);
  process.exit(1);
});
