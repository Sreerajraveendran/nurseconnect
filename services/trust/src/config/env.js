import "dotenv/config";
import { z } from "zod";
import { baseEnvSchema, loadEnv } from "@nurseconnect/common";

/**
 * Trust service configuration. Shared variables (port, Mongo, JWT, CORS, Redis,
 * storage) come from `baseEnvSchema`; MONGODB_URI must point at this service's
 * own database (nc_trust), never the identity database.
 */
const env = loadEnv(
  {
    ...baseEnvSchema,

    // Where the identity service (today: the monolith) answers /internal calls.
    IDENTITY_URL: z.string().url("IDENTITY_URL must be a URL, e.g. http://api:5000"),
    INTERNAL_API_TOKEN: z.string().min(32, "INTERNAL_API_TOKEN must be at least 32 characters"),
  },
  { hint: "Set the trust service's variables (see services/trust/.env.example)." },
);

export default env;
