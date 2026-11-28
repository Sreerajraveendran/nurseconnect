import { createServiceApp } from "@nurseconnect/common";
import env from "./config/env.js";
import routes from "./routes.js";
import { apiLimiter } from "./middleware/rateLimit.js";

/** The payments service app. It stores no uploads. */
export function createApp() {
  return createServiceApp({
    isProduction: env.isProduction,
    corsOrigins: env.corsOrigins,
    apiLimiter,
    routes,
  });
}

export default createApp;
