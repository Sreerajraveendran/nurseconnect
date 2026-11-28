import "dotenv/config";
import { z } from "zod";
import { baseEnvSchema, loadEnv } from "@nurseconnect/common";

/**
 * Shifts service configuration. Shared variables come from `baseEnvSchema`;
 * MONGODB_URI must point at this service's own database (nc_shifts).
 */
const env = loadEnv(
  {
    ...baseEnvSchema,

    // Applications (with job, recruiter and nurse details) are owned by the
    // jobs module - still the monolith until Phase 4.
    JOBS_URL: z.string().url("JOBS_URL must be a URL, e.g. http://api:5000"),
    // Accounts; used only by the demo seeder to find the demo nurses.
    IDENTITY_URL: z.string().url("IDENTITY_URL must be a URL, e.g. http://api:5000"),
    INTERNAL_API_TOKEN: z.string().min(32, "INTERNAL_API_TOKEN must be at least 32 characters"),
  },
  { hint: "Set the shifts service's variables (see services/shifts/.env.example)." },
);

export default env;
