import "dotenv/config";
import { z } from "zod";
import { baseEnvSchema, loadEnv } from "@nurseconnect/common";

/**
 * Jobs service configuration. Shared variables come from `baseEnvSchema`;
 * MONGODB_URI must point at this service's own database (nc_jobs).
 */
const env = loadEnv(
  {
    ...baseEnvSchema,

    // Recruiter and nurse details come from the identity service.
    IDENTITY_URL: z.string().url("IDENTITY_URL must be a URL, e.g. http://identity:5000"),
    // Guards this service's own /internal routes (payments and shifts call
    // them) and authenticates its calls to identity.
    INTERNAL_API_TOKEN: z.string().min(32, "INTERNAL_API_TOKEN must be at least 32 characters"),
  },
  { hint: "Set the jobs service's variables (see services/jobs/.env.example)." },
);

export default env;
