/** The one-off copy of trust collections from the monolith's database. */
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../src/scripts/migrateFromMonolith.js";

let mongo;
let sourceUri;
let targetUri;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  sourceUri = mongo.getUri("portal");
  targetUri = mongo.getUri("nc_trust");
});
afterAll(async () => {
  await mongo?.stop();
});

async function withDb(uri, fn) {
  const conn = await mongoose.createConnection(uri).asPromise();
  try {
    return await fn(conn.db);
  } finally {
    await conn.close();
  }
}

describe("migrateFromMonolith", () => {
  it("copies the three collections with their ids, idempotently, and nothing else", async () => {
    const reviewId = new mongoose.Types.ObjectId();
    await withDb(sourceUri, async (db) => {
      await db.collection("n_reviews").insertOne({ _id: reviewId, rating: 5, user: new mongoose.Types.ObjectId() });
      await db.collection("complaints").insertMany([{ complaint: "a" }, { complaint: "b" }]);
      await db.collection("experiences").insertOne({ email: "x@example.test" });
      await db.collection("users").insertOne({ email: "not-copied@example.test" });
    });

    expect(await migrate({ sourceUri, targetUri, dryRun: true })).toEqual({ n_reviews: 1, complaints: 2, experiences: 1 });
    expect(await withDb(targetUri, (db) => db.collection("complaints").countDocuments())).toBe(0);

    await migrate({ sourceUri, targetUri });
    await migrate({ sourceUri, targetUri }); // re-run: no duplicates

    await withDb(targetUri, async (db) => {
      expect(await db.collection("n_reviews").findOne({ _id: reviewId })).toMatchObject({ rating: 5 });
      expect(await db.collection("complaints").countDocuments()).toBe(2);
      expect(await db.collection("experiences").countDocuments()).toBe(1);
      expect(await db.collection("users").countDocuments()).toBe(0);
    });
  });

  it("refuses to copy a database onto itself", async () => {
    await expect(migrate({ sourceUri, targetUri: sourceUri })).rejects.toThrow(/same database/);
  });
});
