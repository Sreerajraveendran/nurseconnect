import "dotenv/config";
import { z } from "zod";
import { baseEnvSchema, loadEnv, optional } from "@nurseconnect/common";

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

    // Signing secret of the Stripe webhook endpoint ("whsec_..."): from the
    // Stripe dashboard, or printed by `stripe listen` when testing locally.
    // Unset, POST /payment/webhook answers 503.
    STRIPE_WEBHOOK_SECRET: optional(z.string().startsWith("whsec_", "STRIPE_WEBHOOK_SECRET must start with whsec_")),

    // Fixed platform agreement fee, in paise. Server-side so a client cannot
    // choose what it pays.
    AGREEMENT_FEE_PAISE: z.coerce.number().int().positive().default(50_000),

    // Accounts and nurses' Stripe account ids (identity); job details (jobs).
    IDENTITY_URL: z.string().url("IDENTITY_URL must be a URL, e.g. http://identity:5000"),
    JOBS_URL: z.string().url("JOBS_URL must be a URL, e.g. http://jobs:5000"),
    INTERNAL_API_TOKEN: z.string().min(32, "INTERNAL_API_TOKEN must be at least 32 characters"),
  },
  { hint: "Set the payments service's variables (see services/payments/.env.example)." },
);

export default env;
