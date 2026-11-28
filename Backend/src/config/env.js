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

    STRIPE_SECRET_KEY: z.string().min(1, "STRIPE_SECRET_KEY is required"),
    STRIPE_ONBOARDING_RETURN_URL: z.string().url().default("http://localhost:5173/nursepay"),
    STRIPE_ONBOARDING_REFRESH_URL: z.string().url().default("http://localhost:5173/nursepay"),

    // Fixed platform agreement fee, in paise. Server-side so a client cannot
    // choose what it pays.
    AGREEMENT_FEE_PAISE: z.coerce.number().int().positive().default(50_000),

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
  { hint: "Copy Backend/.env.example to Backend/.env and fill in the missing values." },
);

export default env;
