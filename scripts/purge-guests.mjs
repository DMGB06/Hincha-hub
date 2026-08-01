/**
 * Purge idle guest_sessions without an active profile.
 * Usage:
 *   node --env-file=.env scripts/purge-guests.mjs
 *   node --env-file=.env scripts/purge-guests.mjs --days=30 --dry-run
 */
import { createClient } from "@supabase/supabase-js";

const daysArg = process.argv.find((a) => a.startsWith("--days="));
const days = daysArg ? Number.parseInt(daysArg.split("=")[1], 10) : 30;
const dryRun = process.argv.includes("--dry-run");

if (!Number.isFinite(days) || days < 1) {
  console.error("days inválido");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false } });

if (dryRun) {
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const { data: guests, error } = await db
    .from("guest_sessions")
    .select("id, last_seen_at")
    .lt("last_seen_at", cutoff);
  if (error) {
    console.error(error.message);
    process.exit(1);
  }
  const ids = (guests ?? []).map((g) => g.id);
  if (!ids.length) {
    console.log(`[hh] dry-run: 0 guests idle > ${days}d`);
    process.exit(0);
  }
  const { data: profiles, error: pErr } = await db
    .from("profiles")
    .select("guest_id")
    .in("guest_id", ids)
    .is("deleted_at", null);
  if (pErr) {
    console.error(pErr.message);
    process.exit(1);
  }
  const active = new Set((profiles ?? []).map((p) => p.guest_id));
  const doomed = ids.filter((id) => !active.has(id));
  console.log(
    `[hh] dry-run: ${doomed.length} guests would be purged (idle > ${days}d, no active profile)`,
  );
  process.exit(0);
}

const { data, error } = await db.rpc("purge_expired_guests", { p_days: days });
if (error) {
  console.error(`[hh] level=error area=purge code=RPC ${error.message}`);
  process.exit(1);
}
console.log(`[hh] purge_expired_guests days=${days} deleted=${data ?? 0}`);
