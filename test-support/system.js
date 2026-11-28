/**
 * Shared test harness: boots the identity service (services/identity)
 * plus any of the extracted services in one process, wires each service's
 * internal clients to the others over real HTTP (ephemeral ports), and gives
 * tests a gateway that routes every path to its owner - as nginx does.
 *
 *   const { api, app, stop } = useSystem(["jobs", "shifts"]);
 *   await api().post("/job/add")...         // -> jobs
 *   await api().get("/attendance/...")...   // -> shifts
 *
 * One in-memory MongoDB backs every service here; each only reaches other
 * services' data over HTTP, exactly as in production. The env each service
 * validates at import must be set by the calling suite's setup file.
 */
import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, beforeEach } from "vitest";
import { createInternalClient } from "@nurseconnect/common";

/** Public path prefixes of each extracted service (identity owns the rest). */
const PREFIXES = {
  jobs: ["/job", "/api"],
  trust: ["/ratings", "/complaint", "/certificate"],
  payments: ["/payment", "/nursePay"],
  shifts: ["/notifications", "/confirmation", "/attendance"],
  realtime: ["/events"],
};

/**
 * How to load each service, and which other services its internal clients
 * call (identity is always running). Imported lazily so a suite only loads -
 * and needs the env of - the services it uses.
 */
const SERVICES = {
  identity: {
    load: () => import("../services/identity/src/app.js"),
  },
  jobs: {
    load: () => import("../services/jobs/src/app.js"),
    clients: async () => [
      [(await import("../services/jobs/src/clients/identity.js")).setIdentityClient, "identity"],
    ],
  },
  trust: {
    load: () => import("../services/trust/src/app.js"),
    clients: async () => [
      [(await import("../services/trust/src/clients/identity.js")).setIdentityClient, "identity"],
    ],
  },
  payments: {
    load: () => import("../services/payments/src/app.js"),
    clients: async () => [
      [(await import("../services/payments/src/clients/identity.js")).setIdentityClient, "identity"],
      [(await import("../services/payments/src/clients/jobs.js")).setJobsClient, "jobs"],
    ],
  },
  realtime: {
    load: () => import("../services/realtime/src/app.js"),
  },
  shifts: {
    load: () => import("../services/shifts/src/app.js"),
    clients: async () => [
      [(await import("../services/shifts/src/clients/identity.js")).setIdentityClient, "identity"],
      [(await import("../services/shifts/src/clients/jobs.js")).setJobsClient, "jobs"],
    ],
  },
};

export function useSystem(names = []) {
  const running = ["identity", ...names];
  const apps = {};
  const servers = {};
  let mongo;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());

    for (const name of running) {
      const { createApp } = await SERVICES[name].load();
      apps[name] = createApp();
      servers[name] = await new Promise((resolve) => {
        const server = apps[name].listen(0, "127.0.0.1", () => resolve(server));
      });
    }
    await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));

    const internal = (target) => {
      if (!servers[target]) throw new Error(`useSystem: "${target}" is needed - add it to the list`);
      return createInternalClient({
        name: target,
        baseUrl: `http://127.0.0.1:${servers[target].address().port}`,
        token: process.env.INTERNAL_API_TOKEN,
      });
    };
    for (const name of running) {
      for (const [setClient, target] of (await SERVICES[name].clients?.()) ?? []) {
        setClient(internal(target));
      }
    }
  });

  beforeEach(async () => {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
  });

  afterAll(async () => {
    await Promise.all(
      Object.values(servers).map((server) => new Promise((resolve) => server.close(() => resolve()))),
    );
    await mongoose.disconnect();
    await mongo?.stop();
    fs.rmSync(path.resolve(process.cwd(), process.env.UPLOAD_DIR ?? "test-uploads"), {
      recursive: true,
      force: true,
    });
  });

  const ownerOf = (url) =>
    names.find((name) => PREFIXES[name]?.some((prefix) => url === prefix || url.startsWith(`${prefix}/`) || url.startsWith(`${prefix}?`))) ??
    "identity";

  /** A test-side gateway: each request goes to the service that owns its path. */
  const api = () => {
    const verb = (method) => (url) => request(apps[ownerOf(url)])[method](url);
    return { get: verb("get"), post: verb("post"), put: verb("put"), patch: verb("patch"), delete: verb("delete") };
  };

  return {
    api,
    /** Requests straight to one service, bypassing the gateway. */
    app: (name) => request(apps[name]),
    /** A service's base URL, for real HTTP clients (e.g. reading an SSE stream). */
    url: (name) => `http://127.0.0.1:${servers[name].address().port}`,
    /** Takes a service offline (for failure tests). */
    stop: (name) => new Promise((resolve) => servers[name].close(() => resolve())),
  };
}
