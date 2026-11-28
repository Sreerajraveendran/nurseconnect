import { z } from "zod";

/**
 * Helpers for each service's zod-validated environment.
 *
 * dotenv gives a blank line (`FOO=`) as an empty string, not `undefined`, so an
 * `.optional()` field left intentionally blank would otherwise fail
 * validation. `optional` treats empty and whitespace-only values as unset.
 */
export const optional = (schema) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    schema.optional(),
  );

/** Variables every service shares, with identical meaning everywhere. */
export const baseEnvSchema = {
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  CORS_ORIGINS: z.string().default("http://localhost:5173"),
  REDIS_URL: optional(
    z.string().regex(/^rediss?:\/\//, "REDIS_URL must start with redis:// or rediss://"),
  ),

  // Event bus (RabbitMQ) - see events.js. Unset keeps events in-process.
  RABBITMQ_URL: optional(z.string().regex(/^amqps?:\/\//, "RABBITMQ_URL must start with amqp:// or amqps://")),

  // Upload storage - see storage.js.
  STORAGE_DRIVER: z.enum(["disk", "s3"]).default("disk"),
  UPLOAD_DIR: z.string().default("uploads"),
  MAX_UPLOAD_MB: z.coerce.number().positive().default(5),
  S3_ENDPOINT: optional(z.string().url()),
  S3_REGION: z.string().default("us-east-1"),
  S3_BUCKET: z.string().default("nurseconnect-uploads"),
  S3_ACCESS_KEY_ID: optional(z.string()),
  S3_SECRET_ACCESS_KEY: optional(z.string()),
  S3_FORCE_PATH_STYLE: z
    .enum(["true", "false"])
    .default("true")
    .transform((value) => value === "true"),
};

/**
 * Validates `process.env` against `schema`, exits with a readable report on
 * failure, and adds the derived values every service uses.
 */
export function loadEnv(schema, { hint = "Check the service's .env file." } = {}) {
  const parsed = z.object(schema).safeParse(process.env);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("\n");
    console.error(`\nInvalid environment configuration:\n${details}\n\n${hint}\n`);
    process.exit(1);
  }

  const data = parsed.data;
  return Object.freeze({
    ...data,
    isProduction: data.NODE_ENV === "production",
    isTest: data.NODE_ENV === "test",
    corsOrigins: String(data.CORS_ORIGINS ?? "")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
    maxUploadBytes: (data.MAX_UPLOAD_MB ?? 5) * 1024 * 1024,
    storageConfig: {
      driver: data.STORAGE_DRIVER,
      uploadDir: data.UPLOAD_DIR,
      s3: {
        endpoint: data.S3_ENDPOINT,
        region: data.S3_REGION,
        bucket: data.S3_BUCKET,
        accessKeyId: data.S3_ACCESS_KEY_ID,
        secretAccessKey: data.S3_SECRET_ACCESS_KEY,
        forcePathStyle: data.S3_FORCE_PATH_STYLE,
      },
    },
  });
}
