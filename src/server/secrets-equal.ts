import { timingSafeEqual } from "crypto";

/** Constant-time string compare for secrets (length mismatch → false). */
export function secretsEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) {
    // Burn similar work to avoid trivial length oracle.
    timingSafeEqual(left, left);
    return false;
  }
  return timingSafeEqual(left, right);
}
