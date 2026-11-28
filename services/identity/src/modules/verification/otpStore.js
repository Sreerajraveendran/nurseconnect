import crypto from "node:crypto";
import env from "../../config/env.js";
import { getRedis } from "../../config/redis.js";

/**
 * OTP store with expiry and attempt limits. Codes are stored hashed and
 * compared in constant time.
 *
 * Backed by Redis when REDIS_URL is configured, so a code issued by one API
 * instance can be verified by another and survives a restart. Without Redis it
 * falls back to an in-process Map (single instance only).
 */
const MAX_ATTEMPTS = 5;
const ttlMs = env.OTP_TTL_MINUTES * 60 * 1000;

const MESSAGES = {
  missing: "No verification code was requested",
  expired: "Verification code has expired",
  locked: "Too many incorrect attempts, request a new code",
  invalid: "Invalid verification code",
};

function hash(code) {
  return crypto.createHash("sha256").update(String(code)).digest("hex");
}

function matches(codeHash, candidate) {
  const expected = Buffer.from(codeHash, "hex");
  const actual = Buffer.from(hash(candidate), "hex");
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function newCode() {
  // randomInt is drawn from a CSPRNG; Math.random is predictable enough to guess.
  return String(crypto.randomInt(100_000, 1_000_000));
}

// ------------------------------------------------------------------ memory
const memory = new Map();

/** Drops expired entries so the map cannot grow without bound. */
function evictExpired() {
  const now = Date.now();
  for (const [key, entry] of memory) {
    if (entry.expiresAt <= now) memory.delete(key);
  }
}

const memoryStore = {
  async issue(email, code) {
    evictExpired();
    memory.set(email, { codeHash: hash(code), expiresAt: Date.now() + ttlMs, attempts: 0 });
  },

  async verify(email, candidate) {
    evictExpired();
    const entry = memory.get(email);
    if (!entry) return { ok: false, reason: MESSAGES.missing };

    if (entry.expiresAt <= Date.now()) {
      memory.delete(email);
      return { ok: false, reason: MESSAGES.expired };
    }
    if (entry.attempts >= MAX_ATTEMPTS) {
      memory.delete(email);
      return { ok: false, reason: MESSAGES.locked };
    }

    entry.attempts += 1;
    if (!matches(entry.codeHash, candidate)) return { ok: false, reason: MESSAGES.invalid };

    memory.delete(email);
    return { ok: true };
  },
};

// ------------------------------------------------------------------- redis
/**
 * The Redis key outlives the code by this much, so an expired code can still
 * be reported as "expired" rather than "never requested".
 */
const KEY_GRACE_MS = 60 * 60 * 1000;
const keyFor = (email) => `otp:${email}`;

/**
 * Increments the attempt counter only if the entry still exists. A bare
 * HINCRBY on a key that expired in the meantime would recreate it with no TTL.
 */
const INCREMENT_IF_EXISTS = `
if redis.call("EXISTS", KEYS[1]) == 0 then return -1 end
return redis.call("HINCRBY", KEYS[1], "attempts", 1)`;

function redisStore(redis) {
  return {
    async issue(email, code) {
      const key = keyFor(email);
      await redis
        .multi()
        .del(key)
        .hset(key, { codeHash: hash(code), expiresAt: Date.now() + ttlMs, attempts: 0 })
        .pexpire(key, ttlMs + KEY_GRACE_MS)
        .exec();
    },

    async verify(email, candidate) {
      const key = keyFor(email);
      const entry = await redis.hgetall(key);
      if (!entry?.codeHash) return { ok: false, reason: MESSAGES.missing };

      if (Number(entry.expiresAt) <= Date.now()) {
        await redis.del(key);
        return { ok: false, reason: MESSAGES.expired };
      }

      const attempts = Number(await redis.eval(INCREMENT_IF_EXISTS, 1, key));
      if (attempts === -1) return { ok: false, reason: MESSAGES.missing };
      if (attempts > MAX_ATTEMPTS) {
        await redis.del(key);
        return { ok: false, reason: MESSAGES.locked };
      }

      if (!matches(entry.codeHash, candidate)) return { ok: false, reason: MESSAGES.invalid };

      await redis.del(key);
      return { ok: true };
    },
  };
}

function store() {
  const redis = getRedis();
  return redis ? redisStore(redis) : memoryStore;
}

/** Issues a fresh code for `email`, replacing any earlier one. */
export async function issueCode(email) {
  const code = newCode();
  await store().issue(email, code);
  return code;
}

/** Resolves to `{ ok: true }` or `{ ok: false, reason }`. */
export function verifyCode(email, candidate) {
  return store().verify(email, candidate);
}
