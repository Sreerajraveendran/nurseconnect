/**
 * Behaviour that exists because jobs is a separate service: blocked accounts
 * via the shared Redis set, a clean 503 when identity is unreachable, and the
 * one-off migration.
 */
import mongoose from "mongoose";
import RedisMock from "ioredis-mock";
import { afterAll, describe, expect, it } from "vitest";
import { setRedis } from "@nurseconnect/common";
import { migrate } from "../src/scripts/migrateFromMonolith.js";
import { bearer, createAdmin, createJob, registerRecruiter } from "../../../Backend/test/helpers.js";
import { useSystem } from "../../../test-support/system.js";

const redis = new RedisMock();
setRedis(redis);
afterAll(() => setRedis(null));

const { api, stop } = useSystem(["jobs"]);

describe("blocked accounts", () => {
  it("are refused by jobs as soon as identity blocks them", async () => {
    const admin = await createAdmin(api);
    const hospital = await registerRecruiter(api, "hospital");
    await createJob(api, hospital.token);

    await api().put(`/home/block/${hospital.id}`).set(bearer(admin.token)).send({ block: true });
    const res = await api().post("/job/add").set(bearer(hospital.token)).send({});
    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/blocked/);
  });
});

describe("migrateFromMonolith", () => {
  it("copies job postings and applications with their ids, idempotently", async () => {
    const source = mongoose.connection.client.db("portal_jobs_src");
    const jobId = new mongoose.Types.ObjectId();
    await source.collection("addjobs").insertOne({ _id: jobId, title: "Old job" });
    await source.collection("applieddatas").insertOne({ job: jobId, accepted: "Pending" });
    await source.collection("users").insertOne({ email: "not-copied@example.test" });

    const base = mongoose.connection.client.options.hosts[0];
    const uri = (db) => `mongodb://${base.host}:${base.port}/${db}`;
    expect(await migrate({ sourceUri: uri("portal_jobs_src"), targetUri: uri("nc_jobs_test"), dryRun: true }))
      .toEqual({ addjobs: 1, applieddatas: 1 });
    await migrate({ sourceUri: uri("portal_jobs_src"), targetUri: uri("nc_jobs_test") });
    await migrate({ sourceUri: uri("portal_jobs_src"), targetUri: uri("nc_jobs_test") });

    const target = mongoose.connection.client.db("nc_jobs_test");
    expect(await target.collection("addjobs").findOne({ _id: jobId })).toMatchObject({ title: "Old job" });
    expect(await target.collection("applieddatas").countDocuments()).toBe(1);
    expect(await target.collection("users").countDocuments()).toBe(0);
  });
});

describe("identity unavailable", () => {
  // Kept last: it stops the identity service.
  it("answers 503 where recruiter or nurse details are needed", async () => {
    const hospital = await registerRecruiter(api, "hospital");
    await createJob(api, hospital.token);

    await stop("identity");

    const board = await api().get("/job/alljobs");
    expect(board.status).toBe(503);
    expect(board.body).toEqual({ success: false, message: "The identity service is unavailable" });
    // Counts need no account details and still answer.
    expect((await api().get("/api/application-counts").set(bearer(hospital.token))).status).toBe(200);
  });
});
