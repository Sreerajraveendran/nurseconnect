import "dotenv/config";
import { z } from "zod";
import { baseEnvSchema, loadEnv } from "@nurseconnect/common";

/**
 * Payments service configuration. Shared variables come from `baseEnvSchema`;
 * MONGODB_URI must point at this service's own database (nc_payments).
 * Stripe now lives only here - no other service holds the secret key.
 */
const env = loadEnv(
  {
    ...baseEnvSchema,

    STRIPE_SECRET_KEY: z.string().min(1, "STRIPE_SECRET_KEY is required"),
    STRIPE_ONBOARDING_RETURN_URL: z.string().url().default("http://localhost:5173/nursepay"),
    STRIPE_ONBOARDING_REFRESH_URL: z.string().url().default("http://localhost:5173/nursepay"),

    // Fixed platform agreement fee, in paise. Server-side so a client cannot
    // choose what it pays.
    AGREEMENT_FEE_PAISE: z.coerce.number().int().positive().default(50_000),

    // The identity service (today: the monolith), which also still answers
    // the jobs lookups until jobs is extracted.
    IDENTITY_URL: z.string().url("IDENTITY_URL must be a URL, e.g. http://api:5000"),
    JOBS_URL: z.string().url("JOBS_URL must be a URL, e.g. http://api:5000"),
    INTERNAL_API_TOKEN: z.string().min(32, "INTERNAL_API_TOKEN must be at least 32 characters"),
  },
  { hint: "Set the payments service's variables (see services/payments/.env.example)." },
);

export default env;
