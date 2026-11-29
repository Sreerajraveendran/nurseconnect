import { createServiceApp } from "@nurseconnect/common";
import env from "./config/env.js";
import routes from "./routes.js";
import stripeWebhook from "./modules/payments/webhook.js";
import { apiLimiter } from "./middleware/rateLimit.js";

/** The payments service app. It stores no uploads. */
export function createApp() {
  return createServiceApp({
    isProduction: env.isProduction,
    corsOrigins: env.corsOrigins,
    apiLimiter,
    // Before the JSON parser: Stripe signs the raw body.
    rawBodyRoutes: stripeWebhook,
    routes,
  });
}

export default createApp;
