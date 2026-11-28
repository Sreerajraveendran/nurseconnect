import { closeEvents, connectEvents, logger, runService } from "@nurseconnect/common";
import env from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/db.js";
import { connectRedis, disconnectRedis } from "./config/redis.js";
import { createApp } from "./app.js";

runService({
  name: "Jobs service",
  port: env.PORT,
  mode: env.NODE_ENV,
  async start() {
    await connectDatabase();
    // Redis is how blocked accounts are refused here, so production needs it.
    if (env.isProduction && !env.REDIS_URL) {
      throw new Error("REDIS_URL is required in production (blocked-account enforcement)");
    }
    await connectRedis();
    // Publishes change events for the realtime service.
    await connectEvents({ url: env.RABBITMQ_URL, serviceName: "jobs", isProduction: env.isProduction });
    logger.info(`Identity at ${env.IDENTITY_URL}`);
  },
  async stop() {
    await Promise.all([disconnectDatabase(), disconnectRedis(), closeEvents()]);
  },
  createApp,
});
