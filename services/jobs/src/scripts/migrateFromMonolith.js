/**
 * One-off: copies job postings and applications out of the monolith's database into this
 * service's own database, keeping every _id.
 *
 *   SOURCE_MONGODB_URI=mongodb://mongo:27017/portal npm run migrate:from-monolith
 *   ... -- --dry-run      report what would be copied
 *
 * Safe to re-run (upserts by _id). Run it right after the gateway starts
 * routing /job and /api here.
 */
import mongoose from "mongoose";
import { copyCollections, logger } from "@nurseconnect/common";

export const COLLECTIONS = ["addjobs", "applieddatas"];

export function migrate({ sourceUri, targetUri, dryRun = false }) {
  return copyCollections(mongoose, { sourceUri, targetUri, collections: COLLECTIONS, dryRun });
}

// CLI entry point (skipped when imported by tests).
if (process.argv[1]?.endsWith("migrateFromMonolith.js")) {
  const dryRun = process.argv.includes("--dry-run");
  migrate({ sourceUri: process.env.SOURCE_MONGODB_URI, targetUri: process.env.MONGODB_URI, dryRun })
    .then((report) => {
      logger.info(`${dryRun ? "[dry run] would copy" : "Copied"}: ${JSON.stringify(report)}`);
      process.exit(0);
    })
    .catch((error) => {
      logger.error("Migration failed", error.message);
      process.exit(1);
    });
}
