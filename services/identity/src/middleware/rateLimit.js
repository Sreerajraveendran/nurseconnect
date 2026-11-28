import { createRateLimiters } from "@nurseconnect/common";
import env from "../config/env.js";

/** Shared limiters; counters live in Redis when REDIS_URL is set. */
export const { apiLimiter, authLimiter, otpLimiter } = createRateLimiters({
  isProduction: env.isProduction,
});
