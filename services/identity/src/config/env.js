import "dotenv/config";
import { z } from "zod";
import { baseEnvSchema, loadEnv, optional } from "@nurseconnect/common";

/**
 * Every environment variable the API depends on is declared here and validated
 * once, at boot. A missing or malformed value fails fast with a readable
 * report instead of surfacing as `undefined` deep inside a request handler.
 *
 * Variables shared by every service (port, Mongo, JWT, CORS, Redis, storage)
 * come from `baseEnvSchema` in @nurseconnect/common.
 */
const env = loadEnv(
  {
    ...baseEnvSchema,

    JWT_EXPIRES_IN: z.string().default("7d"),

    // Stripe moved to the payments service (Phase 2); this service no longer
    // holds the secret key.

    EMAIL_USER: z.string().email("EMAIL_USER must be a valid email address"),
    EMAIL_PASS: z.string().min(1, "EMAIL_PASS is required"),

    // Optional third-party phone validation. The route reports 503 when absent.
    NUMVERIFY_ACCESS_KEY: optional(z.string()),

    OTP_TTL_MINUTES: z.coerce.number().positive().default(10),

    // Shared secret other services present to call /internal routes. Unset
    // disables those routes (they answer 404).
    INTERNAL_API_TOKEN: optional(z.string().min(32, "INTERNAL_API_TOKEN must be at least 32 characters")),

    // Seed script only; never required for normal boot.
    ADMIN_EMAIL: optional(z.string().email()),
    ADMIN_PASSWORD: optional(z.string().min(8)),
    ADMIN_NAME: z.string().default("Administrator"),
  },
  { hint: "Copy services/identity/.env.example to services/identity/.env and fill in the missing values." },
);

export default env;
