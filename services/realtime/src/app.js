import { Router } from "express";
import { createServiceApp } from "@nurseconnect/common";
import env from "./config/env.js";
import events from "./routes.js";
import { apiLimiter } from "./middleware/rateLimit.js";

/** The realtime service app: everything lives under /events. */
export function createApp() {
  const routes = Router();
  routes.use("/events", events);
  return createServiceApp({
    isProduction: env.isProduction,
    corsOrigins: env.corsOrigins,
    apiLimiter,
    routes,
  });
}

export default createApp;
