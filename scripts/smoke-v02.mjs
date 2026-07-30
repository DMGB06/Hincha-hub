/**
 * Smoke DoD v0.2 (HTTP bootstrap + contenido mesa).
 * Requiere Next en SMOKE_BASE_URL (default :3000) y .env cargado.
 * PartyKit se valida aparte con `npm run party:dev`.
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
  return {
    status: res.status,
    body,
    cookie: (res.headers.get("set-cookie") || "").split(";")[0],
  };
}

async function req(path, { method = "GET", cookie, body, headers = {} } = {}) {
  const h = { ...headers };
  if (cookie) h.cookie = cookie;
  if (body !== undefined) h["content-type"] = "application/json";
  const res = await fetch(`${base}${path}`, {
    method,
    headers: h,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return json(res);
}

async function main() {
  console.log("== DoD smoke v0.2 ==");

  let r = await req("/api/guest/session", {
    method: "POST",
    body: { nick: "HostV02" },
  });
  assert(r.body.ok, "guest host");
  const cookieA = r.cookie;

  r = await req("/api/guest/session", {
    method: "POST",
    body: { nick: "GuestV02" },
  });
  assert(r.body.ok, "guest join");
  const cookieB = r.cookie;

  r = await req("/api/rooms", {
    method: "POST",
    cookie: cookieA,
    body: { nick: "HostV02" },
  });
  assert(r.status === 200 && r.body.ok, "create room");
  const created = r.body.data;
  assert(/^GOL-[A-Z0-9]{4}$/.test(created.code), "code GOL-XXXX");
  assert(created.roomToken && created.party?.host, "token + party host");

  r = await req("/api/rooms/join", {
    method: "POST",
    cookie: cookieB,
    body: { code: created.code, nick: "GuestV02" },
  });
  assert(r.status === 200 && r.body.ok, "join room");
  assert(r.body.data.code === created.code, "same code");

  r = await req(`/api/rooms/${created.code}`);
  assert(r.body.ok && r.body.data.playerCount === 2, "preview 2 players");

  r = await req("/api/rooms/join", {
    method: "POST",
    cookie: cookieB,
    body: { code: created.code, nick: "HostV02" },
  });
  assert(r.status === 409 && r.body.error?.code === "NICK_TAKEN", "nick taken");

  const secret = process.env.ROOM_TOKEN_SECRET;
  assert(secret, "ROOM_TOKEN_SECRET");
  r = await req("/api/internal/mesa", {
    method: "POST",
    headers: { "x-hh-internal": secret },
    body: {
      action: "prepare_round",
      roomId: created.roomId,
      roundIndex: 1,
      gameSlug: "trivia_speed",
    },
  });
  assert(r.body.ok && r.body.data.publicItems?.length > 0, "prepare trivia");
  assert(
    !("correctIndex" in (r.body.data.publicItems[0] || {})),
    "no spoilers",
  );

  r = await req("/api/internal/mesa", {
    method: "POST",
    headers: { "x-hh-internal": secret },
    body: {
      action: "prepare_round",
      roomId: created.roomId,
      roundIndex: 2,
      gameSlug: "either_or",
    },
  });
  assert(r.body.ok && r.body.data.publicItems?.length > 0, "prepare either_or");

  r = await req("/api/internal/mesa", {
    method: "POST",
    headers: { "x-hh-internal": secret },
    body: {
      action: "prepare_round",
      roomId: created.roomId,
      roundIndex: 3,
      gameSlug: "club_dna",
    },
  });
  assert(r.body.ok && r.body.data.publicItems?.length > 0, "prepare club_dna");

  r = await req("/api/solo/catalog", { cookie: cookieA });
  const slugs = (r.body.data?.games || []).map((g) => g.slug);
  assert(slugs.includes("club_dna"), "club dna in solo catalog");

  const { createClient } = await import("@supabase/supabase-js");
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } },
  );
  await db.from("rooms").update({ status: "finished", closed_at: new Date().toISOString() }).eq("id", created.roomId);
  await db.from("guest_sessions").delete().in("nick", ["HostV02", "GuestV02"]);

  console.log("DoD smoke v0.2 OK");
}

main().catch((err) => {
  console.error("DoD smoke v0.2 FAIL:", err.message);
  process.exit(1);
});
