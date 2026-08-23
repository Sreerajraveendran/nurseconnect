import express from "express";
import cors from "cors";
import helmet from "helmet";
import env from "./config/env.js";
import logger from "./config/logger.js";
import routes from "./routes.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import { UPLOAD_ROOT } from "./middleware/upload.js";

/**
 * Builds the Express application. Kept separate from server.js so the app can
 * be imported by tests without binding a port.
 */
export function createApp() {
  const app = express();

  // Trust the reverse proxy in production so req.ip (and therefore rate
  // limiting) reflects the real client rather than the load balancer.
  if (env.isProduction) app.set("trust proxy", 1);

  app.disable("x-powered-by");

  app.use(
    helmet({
      // Uploads are served from this origin and embedded by the SPA on another.
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );

  // An explicit allowlist. The previous `cors()` echoed any origin, which lets
  // any website on the internet call this API with the user's credentials.
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true); // curl, server-to-server
        if (env.corsOrigins.includes(origin)) return callback(null, true);

        // Refuse by withholding the CORS headers rather than throwing. The
        // browser blocks the response either way, but passing an Error here
        // surfaces as a 500 and fills the logs with false faults.
        logger.warn(`Blocked cross-origin request from ${origin}`);
        return callback(null, false);
      },
      credentials: true,
    }),
  );

  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));

  app.use(apiLimiter);

  // Liveness probe for orchestrators and uptime checks.
  app.get("/healthz", (_req, res) => {
    res.status(200).json({ status: "ok", uptime: process.uptime() });
  });

  app.use(
    `/${env.UPLOAD_DIR}`,
    express.static(UPLOAD_ROOT, {
      // Never let an uploaded file be interpreted as a script by the browser.
      setHeaders: (res) => {
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Content-Disposition", "inline");
      },
    }),
  );

  app.use(routes);

  // Order matters: 404 for anything unmatched, then the single error sink.
  app.use(notFoundHandler);
  app.use(errorHandler);

  logger.debug(`CORS allowlist: ${env.corsOrigins.join(", ")}`);

  return app;
}

export default createApp;
