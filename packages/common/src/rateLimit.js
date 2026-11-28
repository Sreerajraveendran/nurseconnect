import rateLimit from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { getRedis } from "./redis.js";

/**
 * RedisStore loads its Lua scripts in the constructor and only awaits those
 * promises on a later request. If Redis is unreachable at that moment the
 * rejection is unhandled, and services treat an unhandled rejection as fatal.
 * Marking them handled here leaves the store to retry on the next request.
 */
class SafeRedisStore extends RedisStore {
  constructor(options) {
    super(options);
    this.incrementScriptSha.catch(() => {});
    this.getScriptSha.catch(() => {});
  }
}

/**
 * Builds the limiter on its first request rather than at import time.
 *
 * Route files import limiters at module load, before the service has
 * connected to Redis. Deferring construction lets every limiter pick up the
 * shared Redis store (so counters are global across instances and services)
 * or fall back to memory.
 */
function lazyLimiter(name, options, shared) {
  let limiter = null;

  return function rateLimited(req, res, next) {
    if (!limiter) {
      const redis = getRedis();
      limiter = rateLimit({
        ...shared,
        ...options,
        store: redis
          ? new SafeRedisStore({
              prefix: `rl:${name}:`,
              sendCommand: (command, ...args) => redis.call(command, ...args),
            })
          : undefined,
      });
    }
    return limiter(req, res, next);
  };
}

/**
 * The platform's three limiters. Every service that mounts `apiLimiter` shares
 * the same Redis counter (`rl:api:<ip>`), so the per-IP ceiling covers the
 * whole API exactly as it did when it was one process.
 */
export function createRateLimiters({ isProduction }) {
  const shared = {
    standardHeaders: true,
    legacyHeaders: false,
    // Rate limiting a local dev loop makes the app hard to work on.
    skip: () => !isProduction && process.env.RATE_LIMIT_IN_DEV !== "true",
    message: { success: false, message: "Too many requests, please try again later" },
    // Built lazily (see above), which express-rate-limit would otherwise flag
    // as "created inside a request handler".
    validate: { creationStack: false },
    // If Redis is down, let traffic through rather than failing every request.
    passOnStoreError: true,
  };

  return {
    /** Broad ceiling applied to the whole API. */
    apiLimiter: lazyLimiter("api", { windowMs: 15 * 60 * 1000, limit: 1000 }, shared),

    /** Credential endpoints: stops unlimited password guessing. */
    authLimiter: lazyLimiter(
      "auth",
      {
        windowMs: 15 * 60 * 1000,
        limit: 10,
        skipSuccessfulRequests: true,
        message: {
          success: false,
          message: "Too many attempts. Please wait 15 minutes and try again.",
        },
      },
      shared,
    ),

    /** OTP sending is billable and abusable; keep it scarce. */
    otpLimiter: lazyLimiter(
      "otp",
      {
        windowMs: 60 * 60 * 1000,
        limit: 5,
        message: {
          success: false,
          message: "Verification code limit reached. Please try again later.",
        },
      },
      shared,
    ),
  };
}
