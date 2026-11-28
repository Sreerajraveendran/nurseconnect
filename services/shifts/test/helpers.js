import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, beforeEach } from "vitest";
import { createInternalClient } from "@nurseconnect/common";
import { createApp as createShiftsApp } from "../src/app.js";
import { setJobsClient } from "../src/clients/jobs.js";
import { setIdentityClient } from "../src/clients/identity.js";
import { createApp as createMonolithApp } from "../../../Backend/src/app.js";

export {
  apply,
  bearer,
  createAdmin,
  createJob,
  registerNurse,
  registerRecruiter,
} from "../../../Backend/test/helpers.js";

const SHIFT_PREFIXES = ["/notifications", "/confirmation", "/attendance"];

/**
 * Boots the monolith (jobs + identity) on a random port and the shifts
 * service in-process, with shifts' internal clients pointed at that port.
 * One in-memory MongoDB backs both in this process; shifts only ever reaches
 * application, job and account data over HTTP.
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
    setJobsClient(internal("jobs"));
    setIdentityClient(internal("identity"));

    ctx.shifts = createShiftsApp();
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

  /**
   * A test-side gateway: each path goes to the app that owns it, as nginx
   * routes it in compose, so contract tests read exactly as before the split.
   */
  const gateway = () => {
    const appFor = (url) =>
      SHIFT_PREFIXES.some((prefix) => url.startsWith(prefix)) ? ctx.shifts : ctx.monolith;
    const verb = (method) => (url) => request(appFor(url))[method](url);
    return { get: verb("get"), post: verb("post"), put: verb("put"), patch: verb("patch"), delete: verb("delete") };
  };

  return {
    api: gateway,
    shiftsApi: () => request(ctx.shifts),
    monolithApi: () => request(ctx.monolith),
    stopMonolith: () => new Promise((resolve) => monolithServer.close(resolve)),
  };
}
