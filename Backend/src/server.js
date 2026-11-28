import env from "./config/env.js";
import { logger } from "@nurseconnect/common";
import { connectDatabase, disconnectDatabase } from "./config/db.js";
import { connectRedis, disconnectRedis } from "./config/redis.js";
import storage from "./config/storage.js";
import { createApp } from "./app.js";

/**
 * Process entry point: connect to Mongo, bind the port, and wire up graceful
 * shutdown. The database connection is awaited first so the server never
 * accepts a request it cannot serve.
 */
async function start() {
  await connectDatabase();
  await connectRedis();
  await storage.init();
  logger.info(`Upload storage: ${storage.name}`);

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`API listening on http://localhost:${env.PORT} [${env.NODE_ENV}]`);
  });

  /** Drains in-flight requests, then closes the DB, then exits. */
  async function shutdown(signal) {
    logger.info(`${signal} received, shutting down`);

    // Force-exit if a connection refuses to drain.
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
        await Promise.all([disconnectDatabase(), disconnectRedis()]);
        process.exit(0);
      } catch (dbError) {
        logger.error("Error closing database connection", dbError);
        process.exit(1);
      }
    });
  }

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  // An unhandled rejection leaves the process in an unknown state; fail loudly
  // rather than continuing to serve traffic from it.
  process.on("unhandledRejection", (reason) => {
    logger.error("Unhandled promise rejection", reason);
    throw reason;
  });

  process.on("uncaughtException", (error) => {
    logger.error("Uncaught exception", error);
    process.exit(1);
  });
}

start().catch((error) => {
  logger.error("Failed to start server", error);
  process.exit(1);
});
