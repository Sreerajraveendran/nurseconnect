/**
 * The payments tests run the payments service together with the monolith
 * (which still answers the identity and jobs internal APIs), over real HTTP.
 * Both read process.env at import, so every variable either needs is set here.
 */
import crypto from "node:crypto";
import { vi } from "vitest";

Object.assign(process.env, {
  NODE_ENV: "test",
  MONGODB_URI: "mongodb://placeholder/test", // tests use an in-memory server
  JWT_SECRET: crypto.randomBytes(48).toString("hex"),
  INTERNAL_API_TOKEN: crypto.randomBytes(32).toString("hex"),
  IDENTITY_URL: "http://127.0.0.1:9", // replaced per run, see helpers.js
  JOBS_URL: "http://127.0.0.1:9",
  CORS_ORIGINS: "http://localhost:5173",
  REDIS_URL: "",
  STORAGE_DRIVER: "disk",
  UPLOAD_DIR: "test-uploads",
  LOG_LEVEL: "error",
  STRIPE_SECRET_KEY: "sk_test_dummy",
  // Webhook signatures are verified for real (only the Stripe API is faked).
  STRIPE_WEBHOOK_SECRET: `whsec_${crypto.randomBytes(24).toString("hex")}`,
  // Monolith-side only:
  JWT_EXPIRES_IN: "1h",
  EMAIL_USER: "noreply@example.test",
  EMAIL_PASS: "unused",
  NUMVERIFY_ACCESS_KEY: "",
});

// Stripe is external: replace it with the in-memory fake.
vi.mock("../src/config/stripe.js", async () => {
  const { fakeStripe } = await import("./fakes.js");
  return { default: fakeStripe };
});

vi.mock("../../identity/src/modules/verification/mailer.js", () => ({
  sendVerificationCode: async () => {},
}));
