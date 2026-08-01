/**
 * Security smoke v0.5: headers, internal auth, rate limits (AB-06/07).
 * Requires Next on SMOKE_BASE_URL (default localhost:3000).
 */
const app =
  process.env.SMOKE_BASE_URL ??
  process.env.NEXT_PUBLIC_APP_URL ??
  "http://localhost:3000";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function main() {
  console.log("== Security smoke v0.5 ==");

  // --- Headers / CSP ---
  const home = await fetch(`${app}/`);
  assert(home.ok, `GET / → ${home.status}`);
  const csp = home.headers.get("content-security-policy");
  assert(csp, "CSP header presente");
  assert(csp.includes("frame-ancestors 'none'"), "CSP frame-ancestors");
  assert(csp.includes("connect-src"), "CSP connect-src");
  assert(
    home.headers.get("x-content-type-options") === "nosniff",
    "nosniff",
  );
  assert(home.headers.get("x-frame-options") === "DENY", "X-Frame-Options");
  assert(
    home.headers.get("cross-origin-opener-policy") === "same-origin",
    "COOP",
  );
  console.log("  · headers/CSP… ok");

  // --- Internal API auth (AB-10 style for HTTP) ---
  const noAuth = await fetch(`${app}/api/internal/mesa`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "prepare_impostor_word", roomId: "x" }),
  });
  const noAuthJson = await noAuth.json();
  assert(noAuth.status === 401, `internal sin secret → 401 (got ${noAuth.status})`);
  assert(noAuthJson.ok === false, "internal sin secret ok:false");
  assert(noAuthJson.error?.code === "UNAUTHORIZED", "UNAUTHORIZED code");

  const badAuth = await fetch(`${app}/api/internal/mesa`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-hh-internal": "definitely-wrong-secret",
    },
    body: JSON.stringify({ action: "prepare_impostor_word", roomId: "x" }),
  });
  assert(badAuth.status === 401, "internal secret malo → 401");
  console.log("  · internal auth… ok");

  // --- Rate limit rooms create (AB-06) ---
  const guestRes = await fetch(`${app}/api/guest/session`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ nick: "RlSmoke" }),
  });
  const guestJson = await guestRes.json();
  assert(guestJson.ok, "guest session");
  const cookie = (guestRes.headers.get("set-cookie") ?? "").split(";")[0];
  assert(cookie, "cookie guest");

  let hitLimit = false;
  let lastStatus = 0;
  let lastCode = "";
  for (let i = 0; i < 20; i++) {
    const res = await fetch(`${app}/api/rooms`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify({ nick: "RlSmoke" }),
    });
    lastStatus = res.status;
    const json = await res.json();
    lastCode = json.error?.code ?? "";
    if (res.status === 429 || json.error?.code === "RATE_LIMITED") {
      hitLimit = true;
      break;
    }
  }
  assert(
    hitLimit,
    `AB-06: esperaba RATE_LIMITED al flood create (last ${lastStatus} ${lastCode})`,
  );
  console.log("  · AB-06 rooms create rate limit… ok");

  // --- Join brute does not leak (AB-07) ---
  const join = await fetch(`${app}/api/rooms/join`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie,
    },
    body: JSON.stringify({ code: "GOL-ZZZZ", nick: "RlSmoke" }),
  });
  const joinJson = await join.json();
  assert(joinJson.ok === false, "join inválido falla");
  assert(
    joinJson.error?.code === "ROOM_NOT_FOUND" ||
      joinJson.error?.code === "RATE_LIMITED",
    `join inválido code seguro (got ${joinJson.error?.code})`,
  );
  assert(
    !JSON.stringify(joinJson).toLowerCase().includes("member"),
    "join inválido no enumera members",
  );
  console.log("  · AB-07 join inválido… ok");

  console.log("Security smoke v0.5 OK");
}

main().catch((error) => {
  console.error("Security smoke v0.5 FAIL:", error.message);
  process.exit(1);
});
