import { closeEvents, connectEvents, logger, runService } from "@nurseconnect/common";
import env from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/db.js";
import { connectRedis, disconnectRedis } from "./config/redis.js";
import storage from "./config/storage.js";
import { syncBlockedAccounts } from "./modules/internal/blockedAccounts.js";
import { createApp } from "./app.js";
import { startConsumers } from "./consumers.js";

runService({
  name: "Identity service",
  port: env.PORT,
  mode: env.NODE_ENV,
  async start() {
    await connectDatabase();
    await connectRedis();
    await storage.init();
    logger.info(`Upload storage: ${storage.name}`);
    // Other services enforce blocks from this set; make it match the database.
    await syncBlockedAccounts();
    // Sets a nurse's agreement when Stripe confirms the agreement fee.
    await connectEvents({ url: env.RABBITMQ_URL, serviceName: "identity", isProduction: env.isProduction });
    await startConsumers();
  },
  async stop() {
    await Promise.all([disconnectDatabase(), disconnectRedis(), closeEvents()]);
  },
  createApp,
});
