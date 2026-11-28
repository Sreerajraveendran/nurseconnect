import mongoose from "mongoose";
import env from "./env.js";
import { logger } from "@nurseconnect/common";

/**
 * Opens the single shared Mongoose connection. Callers await this before the
 * HTTP listener binds, so the process never accepts traffic it cannot serve.
 */
export async function connectDatabase() {
  mongoose.set("strictQuery", true);

  mongoose.connection.on("disconnected", () => {
    logger.warn("MongoDB disconnected");
  });
  mongoose.connection.on("reconnected", () => {
    logger.info("MongoDB reconnected");
  });

  await mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10_000,
  });

  logger.info(`MongoDB connected (${mongoose.connection.name})`);
  return mongoose.connection;
}

export async function disconnectDatabase() {
  await mongoose.connection.close(false);
  logger.info("MongoDB connection closed");
}
