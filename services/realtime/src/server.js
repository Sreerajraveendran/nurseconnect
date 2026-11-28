import { closeEvents, connectEvents, logger, runService } from "@nurseconnect/common";
import env from "./config/env.js";
import { connectRedis, disconnectRedis } from "./config/redis.js";
import { startConsuming } from "./consumer.js";
import { createApp } from "./app.js";

runService({
  name: "Realtime service",
  port: env.PORT,
  mode: env.NODE_ENV,
  async start() {
    // Redis: stream tickets and the blocked-accounts check.
    if (env.isProduction && !env.REDIS_URL) {
      throw new Error("REDIS_URL is required in production (tickets, blocked accounts)");
    }
    await connectRedis();
    await connectEvents({ url: env.RABBITMQ_URL, serviceName: "realtime", isProduction: env.isProduction });
    await startConsuming();
    logger.info("Consuming shift and application events");
  },
  async stop() {
    await Promise.all([disconnectRedis(), closeEvents()]);
  },
  createApp,
});
