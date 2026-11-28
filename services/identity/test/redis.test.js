/**
 * Runs the OTP and rate-limit paths against Redis (ioredis-mock) instead of
 * process memory - the configuration compose uses.
 */
import RedisMock from "ioredis-mock";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { setRedis } from "../src/config/redis.js";
import { sentCodes } from "./fakes.js";
import { useTestApp } from "./helpers.js";

const redis = new RedisMock();

// ioredis-mock has no `call` and no SCRIPT LOAD/EVALSHA. rate-limit-redis needs
// both, so map them onto the EVAL the mock does support.
const scripts = new Map();
redis.call = async (command, ...args) => {
  const name = command.toUpperCase();
  if (name === "SCRIPT" && String(args[0]).toUpperCase() === "LOAD") {
    const sha = `sha${scripts.size + 1}`;
    scripts.set(sha, args[1]);
    return sha;
  }
  if (name === "EVALSHA") {
    const [sha, ...rest] = args;
    return redis.eval(scripts.get(sha), ...rest);
  }
  return redis[command.toLowerCase()](...args);
};
// Must be in place before the first request: limiters bind their store lazily.
setRedis(redis);

const { api } = useTestApp();

afterAll(() => setRedis(null));

describe("OTP codes in Redis", () => {
  it("stores the code hashed, with a TTL, and verifies it once", async () => {
    const email = "redis-otp@example.test";
    await api().post("/mail/send-code").send({ email }).expect(200);

    const entry = await redis.hgetall(`otp:${email}`);
    const code = sentCodes.get(email);
    expect(entry.codeHash).toMatch(/^[0-9a-f]{64}$/);
    expect(entry.codeHash).not.toContain(code);
    expect(await redis.pttl(`otp:${email}`)).toBeGreaterThan(0);

    await api().post("/mail/verify-code").send({ email, code }).expect(200);
    expect(await redis.exists(`otp:${email}`)).toBe(0);
    await api().post("/mail/verify-code").send({ email, code }).expect(400);
  });

  it("locks after five wrong guesses and reports expiry", async () => {
    const email = "redis-lock@example.test";
    await api().post("/mail/send-code").send({ email });
    const code = sentCodes.get(email);
    const wrong = code === "111111" ? "222222" : "111111";
    for (let i = 0; i < 5; i += 1) {
      const res = await api().post("/mail/verify-code").send({ email, code: wrong });
      expect(res.body.message).toBe("Invalid verification code");
    }
    const locked = await api().post("/mail/verify-code").send({ email, code });
    expect(locked.body.message).toMatch(/Too many/);

    const late = "redis-late@example.test";
    await api().post("/mail/send-code").send({ email: late });
    await redis.hset(`otp:${late}`, "expiresAt", Date.now() - 1);
    const expired = await api().post("/mail/verify-code").send({ email: late, code: sentCodes.get(late) });
    expect(expired.body.message).toBe("Verification code has expired");
  });
});

describe("rate limits in Redis", () => {
  beforeAll(() => {
    process.env.RATE_LIMIT_IN_DEV = "true";
  });
  afterAll(() => {
    delete process.env.RATE_LIMIT_IN_DEV;
  });

  it("counts OTP sends in Redis and refuses the sixth in an hour", async () => {
    await redis.flushall();
    const statuses = [];
    for (let i = 0; i < 6; i += 1) {
      const res = await api().post("/mail/send-code").send({ email: `rl${i}@example.test` });
      statuses.push(res.status);
    }
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
    expect(await redis.keys("rl:otp:*")).not.toHaveLength(0);
  });
});
