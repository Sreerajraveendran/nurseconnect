/**
 * Runs before every test file, ahead of any application import.
 *
 * config/env.js validates process.env at import time and exits on failure, so
 * every required variable is set here first. dotenv never overrides a variable
 * that is already set, so these also shield the tests from a developer's
 * services/identity/.env (even an empty string counts as "set").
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
  EMAIL_USER: "noreply@example.test",
  EMAIL_PASS: "unused",
  NUMVERIFY_ACCESS_KEY: "",
  UPLOAD_DIR: "test-uploads",
  REDIS_URL: "",
  STORAGE_DRIVER: "disk",
  LOG_LEVEL: "error",
});

// SMTP is an external service: replace it with an in-memory fake.
vi.mock("../src/modules/verification/mailer.js", async () => {
  const { sentCodes } = await import("./fakes.js");
  return {
    sendVerificationCode: async (email, code) => {
      sentCodes.set(email, code);
    },
  };
});
