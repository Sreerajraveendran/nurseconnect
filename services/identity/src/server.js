import { logger, runService } from "@nurseconnect/common";
import env from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/db.js";
import { connectRedis, disconnectRedis } from "./config/redis.js";
import storage from "./config/storage.js";
import { syncBlockedAccounts } from "./modules/internal/blockedAccounts.js";
import { createApp } from "./app.js";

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
  },
  async stop() {
    await Promise.all([disconnectDatabase(), disconnectRedis()]);
  },
  createApp,
});
