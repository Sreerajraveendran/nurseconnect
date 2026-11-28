/**
 * One-off data move for extracting a service: copies whole collections from
 * the monolith's database into the new service's database, keeping every _id
 * (so references held elsewhere stay valid).
 *
 * Idempotent: documents are upserted by _id, so re-running copies only what
 * changed. The source collections are left in place for manual removal once
 * the move is verified. The service passes its own mongoose import.
 */
export async function copyCollections(mongoose, { sourceUri, targetUri, collections, dryRun = false }) {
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
    for (const name of collections) {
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
