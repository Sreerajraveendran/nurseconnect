import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, beforeEach } from "vitest";
import { createApp } from "../src/app.js";
import User from "../src/modules/users/users.model.js";

/** A valid 1x1 PNG, for endpoints that require an image upload. */
export const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

/**
 * Password for every account a test creates. Generated per run so no
 * credential-shaped string lives in the repo; the accounts only ever exist in
 * the in-memory database anyway. The suffix satisfies any complexity rule.
 */
export const PASSWORD = `${crypto.randomBytes(12).toString("base64url")}Aa1!`;

/**
 * Wires an in-memory MongoDB and a fresh app into the calling test file.
 * Collections are wiped before each test, so tests never depend on each other.
 */
export function useTestApp() {
  let mongo;
  const ctx = { app: null };

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
    await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));
    ctx.app = createApp();
  });

  beforeEach(async () => {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongo?.stop();
    fs.rmSync(path.resolve(process.cwd(), process.env.UPLOAD_DIR), {
      recursive: true,
      force: true,
    });
  });

  return {
    /** supertest bound to the app; `.as(token)` adds the bearer header. */
    api: () => request(ctx.app),
  };
}

export const bearer = (token) => ({ Authorization: `Bearer ${token}` });

let seq = 0;
const uniqueEmail = (prefix) => `${prefix}${++seq}@example.test`;

/** Registers a recruiter (`user`) or hospital through the public endpoint. */
export async function registerRecruiter(api, role = "hospital", overrides = {}) {
  const email = overrides.email ?? uniqueEmail(role);
  const res = await api()
    .post("/home/register")
    .field("name", overrides.name ?? `Test ${role}`)
    .field("email", email)
    .field("password", PASSWORD)
    .field("role", role)
    .attach("image", PNG, "avatar.png");
  if (res.status !== 201) throw new Error(`register ${role} failed: ${res.status} ${res.text}`);
  return { id: res.body.data._id, token: res.body.token, email, body: res.body };
}

export async function registerNurse(api, overrides = {}) {
  const email = overrides.email ?? uniqueEmail("nurse");
  const res = await api()
    .post("/nurse/register")
    .send({ name: overrides.name ?? "Test Nurse", email, password: PASSWORD, phone: "9999999999" });
  if (res.status !== 201) throw new Error(`register nurse failed: ${res.status} ${res.text}`);
  return { id: res.body.data._id, token: res.body.token, email, body: res.body };
}

/** Admins cannot self-register; create one directly, then sign in normally. */
export async function createAdmin(api) {
  const email = uniqueEmail("admin");
  await User.create({ name: "Admin", email, password: PASSWORD, role: "admin" });
  const res = await api().post("/home/login").send({ email, password: PASSWORD, role: "admin" });
  if (res.status !== 200) throw new Error(`admin login failed: ${res.status} ${res.text}`);
  return { id: res.body.data._id, token: res.body.token, email };
}

export const JOB = {
  title: "ICU night shift",
  description: "<p>Cover the ICU <script>alert(1)</script>overnight</p>",
  category: "ICU",
  location: "Kochi",
  coordinates: [9.93, 76.26],
  level: "Senior",
  salary: 2500,
  date: "2026-12-15",
  startingTime: "20:00",
  endingTime: "08:00",
};

export async function createJob(api, token, overrides = {}) {
  const res = await api().post("/job/add").set(bearer(token)).send({ ...JOB, ...overrides });
  if (res.status !== 201) throw new Error(`create job failed: ${res.status} ${res.text}`);
  return res.body.data;
}

export async function apply(api, nurseToken, jobId) {
  const res = await api().post("/api/application").set(bearer(nurseToken)).send({ jobId });
  if (res.status !== 201) throw new Error(`apply failed: ${res.status} ${res.text}`);
  return res.body;
}
