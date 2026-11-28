/**
 * One-off: copies the trust collections out of the monolith's database into
 * this service's own database, keeping every _id (so ids the frontend or
 * other records hold stay valid).
 *
 *   SOURCE_MONGODB_URI=mongodb://mongo:27017/portal npm run migrate:from-monolith
 *   ... -- --dry-run      report what would be copied
 *
 * Safe to re-run: documents are upserted by _id, so a second run copies only
 * what changed. Run it right after the gateway starts routing /ratings,
 * /complaint and /certificate to this service - from then on the monolith
 * receives no new trust writes, so nothing can be missed.
 *
 * The source collections are left in place; drop them by hand once verified.
 */
import mongoose from "mongoose";
import { logger } from "@nurseconnect/common";

export const COLLECTIONS = ["n_reviews", "complaints", "experiences"];

export async function migrate({ sourceUri, targetUri, dryRun = false }) {
  if (!sourceUri) throw new Error("SOURCE_MONGODB_URI is required");
  if (!targetUri) throw new Error("MONGODB_URI is required");

  const source = await mongoose.createConnection(sourceUri).asPromise();
  const target = await mongoose.createConnection(targetUri).asPromise();

  if (source.name === target.name && source.host === target.host && source.port === target.port) {
    await Promise.all([source.close(), target.close()]);
    throw new Error("Source and target are the same database");
  }

  const report = {};
  try {
    for (const name of COLLECTIONS) {
      const docs = await source.db.collection(name).find({}).toArray();
      report[name] = docs.length;
      if (dryRun || docs.length === 0) continue;

      await target.db.collection(name).bulkWrite(
        docs.map((doc) => ({
          replaceOne: { filter: { _id: doc._id }, replacement: doc, upsert: true },
        })),
        { ordered: false },
      );
    }
  } finally {
    await Promise.all([source.close(), target.close()]);
  }
  return report;
}

// CLI entry point (skipped when imported by tests).
if (process.argv[1]?.endsWith("migrateFromMonolith.js")) {
  const dryRun = process.argv.includes("--dry-run");
  migrate({
    sourceUri: process.env.SOURCE_MONGODB_URI,
    targetUri: process.env.MONGODB_URI,
    dryRun,
  })
    .then((report) => {
      logger.info(`${dryRun ? "[dry run] would copy" : "Copied"}: ${JSON.stringify(report)}`);
      process.exit(0);
    })
    .catch((error) => {
      logger.error("Migration failed", error.message);
      process.exit(1);
    });
}
