import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, beforeEach } from "vitest";
import { createInternalClient } from "@nurseconnect/common";
import { createApp as createPaymentsApp } from "../src/app.js";
import { setIdentityClient } from "../src/clients/identity.js";
import { setJobsClient } from "../src/clients/jobs.js";
import { createApp as createMonolithApp } from "../../../Backend/src/app.js";

export {
  apply,
  bearer,
  createAdmin,
  createJob,
  registerNurse,
  registerRecruiter,
} from "../../../Backend/test/helpers.js";

/**
 * Boots the monolith (identity + jobs) on a random port and the payments
 * service in-process, with payments' internal clients pointed at that port.
 * One in-memory MongoDB backs both in this process; payments only ever
 * reaches account and job data over HTTP.
 */
export function useServices() {
  let mongo;
  let monolithServer;
  const ctx = {};

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
    await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));

    ctx.monolith = createMonolithApp();
    monolithServer = await new Promise((resolve) => {
      const server = ctx.monolith.listen(0, "127.0.0.1", () => resolve(server));
    });
    const internal = (name) =>
      createInternalClient({
        name,
        baseUrl: `http://127.0.0.1:${monolithServer.address().port}`,
        token: process.env.INTERNAL_API_TOKEN,
      });
    setIdentityClient(internal("identity"));
    setJobsClient(internal("jobs"));

    ctx.payments = createPaymentsApp();
  });

  beforeEach(async () => {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
  });

  afterAll(async () => {
    await new Promise((resolve) => monolithServer?.close(resolve));
    await mongoose.disconnect();
    await mongo?.stop();
    fs.rmSync(path.resolve(process.cwd(), process.env.UPLOAD_DIR), { recursive: true, force: true });
  });

  return {
    /** Requests to the payments service. */
    api: () => request(ctx.payments),
    /** Requests to the monolith (accounts, jobs, applications). */
    monolithApi: () => request(ctx.monolith),
    stopMonolith: () => new Promise((resolve) => monolithServer.close(resolve)),
  };
}
