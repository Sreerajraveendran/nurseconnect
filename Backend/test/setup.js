/**
 * Runs before every test file, ahead of any application import.
 *
 * config/env.js validates process.env at import time and exits on failure, so
 * every required variable is set here first. dotenv never overrides a variable
 * that is already set, so these also shield the tests from a developer's
 * Backend/.env (even an empty string counts as "set").
 */
import crypto from "node:crypto";
import { vi } from "vitest";

Object.assign(process.env, {
  NODE_ENV: "test",
  MONGODB_URI: "mongodb://placeholder/test", // tests connect to an in-memory server instead
  // Random per run: no secret-shaped value in the repo, and tokens from one run
  // are worthless in the next.
  JWT_SECRET: crypto.randomBytes(48).toString("hex"),
  INTERNAL_API_TOKEN: crypto.randomBytes(32).toString("hex"),
  JWT_EXPIRES_IN: "1h",
  CORS_ORIGINS: "http://localhost:5173",
  STRIPE_SECRET_KEY: "sk_test_dummy",
  EMAIL_USER: "noreply@example.test",
  EMAIL_PASS: "unused",
  NUMVERIFY_ACCESS_KEY: "",
  UPLOAD_DIR: "test-uploads",
  REDIS_URL: "",
  STORAGE_DRIVER: "disk",
  LOG_LEVEL: "error",
});

// Stripe and SMTP are external services: replace them with in-memory fakes.
vi.mock("../src/config/stripe.js", async () => {
  const { fakeStripe } = await import("./fakes.js");
  return { default: fakeStripe };
});

vi.mock("../src/modules/verification/mailer.js", async () => {
  const { sentCodes } = await import("./fakes.js");
  return {
    sendVerificationCode: async (email, code) => {
      sentCodes.set(email, code);
    },
  };
});
