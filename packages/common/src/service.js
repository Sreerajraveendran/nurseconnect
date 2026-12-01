import express from "express";
import cors from "cors";
import helmet from "helmet";
import logger from "./logger.js";
import { createErrorHandler, notFoundHandler } from "./errors.js";
import { UPLOAD_URL_PREFIX } from "./upload.js";

/**
 * The Express app every NurseConnect service starts from: security headers,
 * CORS allowlist, optional raw-body routes, body parsing, the shared rate
 * limit, /healthz, optional /uploads serving, the service's own routes, then
 * 404 and the error sink.
 */
export function createServiceApp({
  isProduction = false,
  corsOrigins = [],
  maxUploadMb = 5,
  apiLimiter,
  storage,
  routes,
  rawBodyRoutes,
}) {
  const app = express();

  // Behind the gateway: trust exactly one proxy hop, so req.ip (and therefore
  // rate limiting) is the real client rather than the gateway.
  if (isProduction) app.set("trust proxy", 1);

  app.disable("x-powered-by");

  app.use(
    helmet({
      // Uploads are served from this origin and embedded by the SPA on another.
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );

  // An explicit allowlist; anything else gets no CORS headers (not an error).
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true); // curl, server-to-server
        if (corsOrigins.includes(origin)) return callback(null, true);
        logger.warn(`Blocked cross-origin request from ${origin}`);
        return callback(null, false);
      },
      credentials: true,
    }),
  );

  // Kubernetes health check. Keep this before rate limiting so probes
  // are never rejected because of API request limits.
  app.get("/healthz", (_req, res) => {
    res.status(200).json({ status: "ok", uptime: process.uptime() });
  });

  // Routes that must see the exact bytes sent - e.g. a Stripe webhook, whose
  // signature covers the raw body - are mounted before the body parsers.
  if (rawBodyRoutes) app.use(rawBodyRoutes);

  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));

  if (apiLimiter) app.use(apiLimiter);

  if (storage) app.use(UPLOAD_URL_PREFIX, storage.serve());

  app.use(routes);

  app.use(notFoundHandler);
  app.use(createErrorHandler({ isProduction, maxUploadMb }));

  return app;
}

/**
 * Opens the process's Mongoose connection. The service passes in its own
 * mongoose import so models and connection are guaranteed to be one instance.
 */
export async function connectMongo(mongoose, uri) {
  mongoose.set("strictQuery", true);
  mongoose.connection.on("disconnected", () =>
    logger.warn("MongoDB disconnected"),
  );
  mongoose.connection.on("reconnected", () =>
    logger.info("MongoDB reconnected"),
  );
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  logger.info(`MongoDB connected (${mongoose.connection.name})`);
  return mongoose.connection;
}

export async function disconnectMongo(mongoose) {
  await mongoose.connection.close(false);
  logger.info("MongoDB connection closed");
}

/**
 * Process entry point shared by every service: run `start` (connect to
 * dependencies) before binding the port, then drain and run `stop` on
 * SIGTERM/SIGINT. Unhandled rejections and exceptions are fatal.
 */
export function runService({ name, port, mode, start, stop, createApp }) {
  async function boot() {
    await start();

    const app = createApp();
    const server = app.listen(port, () => {
      logger.info(`${name} listening on http://localhost:${port} [${mode}]`);
    });

    async function shutdown(signal) {
      logger.info(`${signal} received, shutting down`);

      const forceExit = setTimeout(() => {
        logger.error("Shutdown timed out, forcing exit");
        process.exit(1);
      }, 10_000);
      forceExit.unref();

      server.close(async (error) => {
        if (error) {
          logger.error("Error closing HTTP server", error);
          process.exit(1);
        }
        try {
          await stop();
          process.exit(0);
        } catch (stopError) {
          logger.error("Error during shutdown", stopError);
          process.exit(1);
        }
      });
    }

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));

    process.on("unhandledRejection", (reason) => {
      logger.error("Unhandled promise rejection", reason);
      throw reason;
    });
    process.on("uncaughtException", (error) => {
      logger.error("Uncaught exception", error);
      process.exit(1);
    });
  }

  boot().catch((error) => {
    logger.error(`Failed to start ${name}`, error);
    process.exit(1);
  });
}
