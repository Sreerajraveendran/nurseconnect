import { createRateLimiters } from "@nurseconnect/common";
import env from "../config/env.js";

/** Same `rl:api:<ip>` counter as every other service: one per-IP ceiling. */
export const { apiLimiter } = createRateLimiters({ isProduction: env.isProduction });
