import { closeEvents, connectEvents, logger, runService } from "@nurseconnect/common";
import env from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/db.js";
import { connectRedis, disconnectRedis } from "./config/redis.js";
import { createApp } from "./app.js";
import { startConsumers } from "./consumers.js";

runService({
  name: "Shifts service",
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
    await connectEvents({ url: env.RABBITMQ_URL, serviceName: "shifts", isProduction: env.isProduction });
    // Marks shifts paid when Stripe confirms their payment.
    await startConsumers();
    logger.info(`Applications from ${env.JOBS_URL}`);
  },
  async stop() {
    await Promise.all([disconnectDatabase(), disconnectRedis(), closeEvents()]);
  },
  createApp,
});
