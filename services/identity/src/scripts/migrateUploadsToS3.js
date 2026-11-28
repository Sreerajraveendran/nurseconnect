/**
 * One-off: copies every file under UPLOAD_DIR (the old disk storage) into the
 * S3 bucket, under the same key, so existing records keep resolving after
 * switching STORAGE_DRIVER to "s3". Safe to re-run: keys already in the bucket
 * are skipped.
 *
 *   docker compose exec api npm run migrate:uploads
 *   npm run migrate:uploads --workspace=backend -- --dry-run
 */
import fs from "node:fs";
import path from "node:path";
import { logger } from "@nurseconnect/common";
import env from "../config/env.js";
import { s3Driver } from "../config/storage.js";

const CONTENT_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".pdf": "application/pdf",
  ".svg": "image/svg+xml",
};

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const root = path.resolve(process.cwd(), env.UPLOAD_DIR);

  if (!fs.existsSync(root)) {
    logger.info(`Nothing to migrate: ${root} does not exist`);
    return;
  }

  const bucket = s3Driver();
  await bucket.init();
  const existing = new Set(await bucket.listKeys(""));

  const files = fs
    .readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
    .map((entry) => entry.name);

  let copied = 0;
  let skipped = 0;
  for (const name of files) {
    if (existing.has(name)) {
      skipped += 1;
      continue;
    }
    const contentType =
      CONTENT_TYPES[path.extname(name).toLowerCase()] ?? "application/octet-stream";
    if (!dryRun) {
      await bucket.putObject(name, fs.readFileSync(path.join(root, name)), contentType);
    }
    copied += 1;
  }

  logger.info(
    `${dryRun ? "[dry run] would copy" : "Copied"} ${copied} file(s) to bucket ` +
      `"${env.S3_BUCKET}"; ${skipped} already present.`,
  );
}

main().catch((error) => {
  logger.error("Upload migration failed", error);
  process.exit(1);
});
