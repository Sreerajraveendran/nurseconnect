import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, beforeEach } from "vitest";
import { createInternalClient } from "@nurseconnect/common";
import { createApp as createTrustApp } from "../src/app.js";
import { setIdentityClient } from "../src/clients/identity.js";
import { createApp as createIdentityApp } from "../../../Backend/src/app.js";

export {
  PNG,
  bearer,
  createAdmin,
  registerNurse,
  registerRecruiter,
} from "../../../Backend/test/helpers.js";

/**
 * Boots identity (listening on a random port) and trust (in-process), with
 * trust's identity client pointed at that port. One in-memory MongoDB backs
 * both in this process; trust only ever reaches account data over HTTP.
 */
export function useServices() {
  let mongo;
  let identityServer;
  const ctx = {};

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
    await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));

    ctx.identity = createIdentityApp();
    identityServer = await new Promise((resolve) => {
      const server = ctx.identity.listen(0, "127.0.0.1", () => resolve(server));
    });
    setIdentityClient(
      createInternalClient({
        name: "identity",
        baseUrl: `http://127.0.0.1:${identityServer.address().port}`,
        token: process.env.INTERNAL_API_TOKEN,
      }),
    );

    ctx.trust = createTrustApp();
  });

  beforeEach(async () => {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
  });

  afterAll(async () => {
    await new Promise((resolve) => identityServer?.close(resolve));
    await mongoose.disconnect();
    await mongo?.stop();
    fs.rmSync(path.resolve(process.cwd(), process.env.UPLOAD_DIR), { recursive: true, force: true });
  });

  return {
    /** Requests to the trust service. */
    api: () => request(ctx.trust),
    /** Requests to the identity service (accounts, login, /uploads). */
    identityApi: () => request(ctx.identity),
    stopIdentity: () => new Promise((resolve) => identityServer.close(resolve)),
  };
}
