import Redis from "ioredis";
import { logger } from "@nurseconnect/common";
import env from "./env.js";

/**
 * The process's Redis connection, or null when REDIS_URL is unset.
 *
 * Redis holds the state that must be shared between API instances: OTP codes
 * and rate-limit counters. Without it both fall back to process memory, which
 * is fine for a single local process and wrong for anything scaled out.
 */
let client = null;

export function getRedis() {
  return client;
}

/** For tests: inject a client (e.g. ioredis-mock) or reset to null. */
export function setRedis(instance) {
  client = instance;
}

export async function connectRedis() {
  if (!env.REDIS_URL) {
    const message =
      "REDIS_URL is not set: OTP codes and rate limits are kept in process memory " +
      "(fine for one local process, wrong for more than one instance)";
    if (env.isProduction) logger.warn(message);
    else logger.debug(message);
    return null;
  }

  client = new Redis(env.REDIS_URL, {
    lazyConnect: true,
    // Fail a command quickly while Redis is down rather than hanging requests.
    maxRetriesPerRequest: 2,
    enableOfflineQueue: true,
  });

  client.on("error", (error) => logger.error("Redis error", error.message));
  client.on("reconnecting", () => logger.warn("Redis reconnecting"));

  await client.connect();
  logger.info("Redis connected");
  return client;
}

export async function disconnectRedis() {
  if (!client) return;
  await client.quit();
  client = null;
  logger.info("Redis connection closed");
}
