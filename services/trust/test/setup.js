/**
 * The trust tests run the trust service *together with* the identity service
 * (today: the monolith in Backend/), talking over real HTTP - the same
 * contract they have in production. Both read process.env at import, so every
 * variable either needs is set here first.
 */
import crypto from "node:crypto";
import { vi } from "vitest";

Object.assign(process.env, {
  NODE_ENV: "test",
  MONGODB_URI: "mongodb://placeholder/test", // tests use an in-memory server
  JWT_SECRET: crypto.randomBytes(48).toString("hex"),
  INTERNAL_API_TOKEN: crypto.randomBytes(32).toString("hex"),
  IDENTITY_URL: "http://127.0.0.1:9", // replaced per run, see helpers.js
  CORS_ORIGINS: "http://localhost:5173",
  REDIS_URL: "",
  STORAGE_DRIVER: "disk",
  UPLOAD_DIR: "test-uploads",
  LOG_LEVEL: "error",
  // Identity-side only:
  JWT_EXPIRES_IN: "1h",
  STRIPE_SECRET_KEY: "sk_test_dummy",
  EMAIL_USER: "noreply@example.test",
  EMAIL_PASS: "unused",
  NUMVERIFY_ACCESS_KEY: "",
});

// The identity service's external dependencies, faked as in its own tests.
vi.mock("../../../Backend/src/config/stripe.js", () => ({ default: {} }));
vi.mock("../../../Backend/src/modules/verification/mailer.js", () => ({
  sendVerificationCode: async () => {},
}));
