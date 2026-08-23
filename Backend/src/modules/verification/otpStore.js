import crypto from "node:crypto";
import env from "../../config/env.js";

/**
 * In-process OTP store with expiry and attempt limits.
 *
 * Deliberately still in memory, matching the previous behaviour, but the codes
 * now expire, are capped at a few guesses, are stored hashed, and are compared
 * in constant time. Note the tradeoffs this inherits: codes are lost on restart
 * and are not shared between instances, so this must move to Redis before the
 * API is scaled horizontally.
 */
const MAX_ATTEMPTS = 5;
const store = new Map();

const ttlMs = env.OTP_TTL_MINUTES * 60 * 1000;

function hash(code) {
  return crypto.createHash("sha256").update(String(code)).digest("hex");
}

/** Drops expired entries so the map cannot grow without bound. */
function evictExpired() {
  const now = Date.now();
  for (const [key, entry] of store) {
    if (entry.expiresAt <= now) store.delete(key);
  }
}

export function issueCode(email) {
  evictExpired();

  // randomInt is drawn from a CSPRNG; Math.random is predictable enough to guess.
  const code = String(crypto.randomInt(100_000, 1_000_000));

  store.set(email, {
    codeHash: hash(code),
    expiresAt: Date.now() + ttlMs,
    attempts: 0,
  });

  return code;
}

export function verifyCode(email, candidate) {
  evictExpired();

  const entry = store.get(email);
  if (!entry) return { ok: false, reason: "No verification code was requested" };

  if (entry.expiresAt <= Date.now()) {
    store.delete(email);
    return { ok: false, reason: "Verification code has expired" };
  }

  if (entry.attempts >= MAX_ATTEMPTS) {
    store.delete(email);
    return { ok: false, reason: "Too many incorrect attempts, request a new code" };
  }

  entry.attempts += 1;

  const expected = Buffer.from(entry.codeHash, "hex");
  const actual = Buffer.from(hash(candidate), "hex");
  const matches =
    expected.length === actual.length && crypto.timingSafeEqual(expected, actual);

  if (!matches) return { ok: false, reason: "Invalid verification code" };

  store.delete(email);
  return { ok: true };
}
