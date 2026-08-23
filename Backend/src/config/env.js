import "dotenv/config";
import { z } from "zod";

/**
 * dotenv gives a blank line (`FOO=`) as an empty string, not `undefined`, so an
 * `.optional()` field left intentionally blank would otherwise fail validation.
 * Treat empty and whitespace-only values as "not set".
 */
const optional = (schema) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    schema.optional(),
  );

/**
 * Every environment variable the API depends on is declared here and validated
 * once, at boot. A missing or malformed value fails fast with a readable
 * report instead of surfacing as `undefined` deep inside a request handler.
 */
const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(5000),

  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),

  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET must be at least 32 characters"),
  JWT_EXPIRES_IN: z.string().default("7d"),

  // Comma-separated list of browser origins allowed to call this API.
  CORS_ORIGINS: z.string().default("http://localhost:5173"),

  STRIPE_SECRET_KEY: z.string().min(1, "STRIPE_SECRET_KEY is required"),
  STRIPE_ONBOARDING_RETURN_URL: z
    .string()
    .url()
    .default("http://localhost:5173/nursepay"),
  STRIPE_ONBOARDING_REFRESH_URL: z
    .string()
    .url()
    .default("http://localhost:5173/nursepay"),

  // Fixed platform agreement fee, in paise. Server-side so a client cannot
  // choose what it pays.
  AGREEMENT_FEE_PAISE: z.coerce.number().int().positive().default(50_000),

  EMAIL_USER: z.string().email("EMAIL_USER must be a valid email address"),
  EMAIL_PASS: z.string().min(1, "EMAIL_PASS is required"),

  // Optional third-party phone validation. The route reports 503 when absent.
  NUMVERIFY_ACCESS_KEY: optional(z.string()),

  UPLOAD_DIR: z.string().default("uploads"),
  MAX_UPLOAD_MB: z.coerce.number().positive().default(5),

  OTP_TTL_MINUTES: z.coerce.number().positive().default(10),

  // Seed script only; never required for normal boot.
  ADMIN_EMAIL: optional(z.string().email()),
  ADMIN_PASSWORD: optional(z.string().min(8)),
  ADMIN_NAME: z.string().default("Administrator"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("\n");

  console.error(
    `\nInvalid environment configuration:\n${details}\n\n` +
      `Copy Backend/.env.example to Backend/.env and fill in the missing values.\n`,
  );
  process.exit(1);
}

const env = Object.freeze({
  ...parsed.data,
  isProduction: parsed.data.NODE_ENV === "production",
  isTest: parsed.data.NODE_ENV === "test",
  corsOrigins: parsed.data.CORS_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  maxUploadBytes: parsed.data.MAX_UPLOAD_MB * 1024 * 1024,
});

export default env;
