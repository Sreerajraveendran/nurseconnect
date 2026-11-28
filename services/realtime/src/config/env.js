import "dotenv/config";
import { baseEnvSchema, loadEnv } from "@nurseconnect/common";

/**
 * Realtime service configuration. It has no database of its own: it holds
 * browser connections, consumes events from RabbitMQ and keeps short-lived
 * stream tickets in Redis.
 */
const { MONGODB_URI: _unused, ...shared } = baseEnvSchema;

const env = loadEnv(shared, {
  hint: "Set the realtime service's variables (see services/realtime/.env.example).",
});

export default env;
