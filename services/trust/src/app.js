import { createServiceApp } from "@nurseconnect/common";
import env from "./config/env.js";
import routes from "./routes.js";
import { apiLimiter } from "./middleware/rateLimit.js";

/**
 * The trust service app. It writes uploads to shared storage but does not
 * serve /uploads - the gateway routes that prefix to one place for all
 * services.
 */
export function createApp() {
  return createServiceApp({
    isProduction: env.isProduction,
    corsOrigins: env.corsOrigins,
    maxUploadMb: env.MAX_UPLOAD_MB,
    apiLimiter,
    routes,
  });
}

export default createApp;
