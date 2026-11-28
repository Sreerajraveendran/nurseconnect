import { createServiceApp, logger } from "@nurseconnect/common";
import env from "./config/env.js";
import storage from "./config/storage.js";
import routes from "./routes.js";
import { apiLimiter } from "./middleware/rateLimit.js";

/**
 * Builds the Express application. Kept separate from server.js so the app can
 * be imported by tests without binding a port.
 */
export function createApp() {
  logger.debug(`CORS allowlist: ${env.corsOrigins.join(", ")}`);

  return createServiceApp({
    isProduction: env.isProduction,
    corsOrigins: env.corsOrigins,
    maxUploadMb: env.MAX_UPLOAD_MB,
    apiLimiter,
    // Serves /uploads for every service: they all write to the same storage.
    storage,
    routes,
  });
}

export default createApp;
