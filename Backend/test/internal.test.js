/**
 * The identity service's contract with other services: the internal account
 * lookup and the shared blocked-accounts set.
 */
import RedisMock from "ioredis-mock";
import { afterAll, describe, expect, it } from "vitest";
import { setRedis } from "../src/config/redis.js";
import { syncBlockedAccounts } from "../src/modules/internal/blockedAccounts.js";
import { bearer, createAdmin, createJob, registerNurse, registerRecruiter, useTestApp } from "./helpers.js";

const redis = new RedisMock();
setRedis(redis);
afterAll(() => setRedis(null));

const { api } = useTestApp();
const internal = () => ({ "X-Internal-Token": process.env.INTERNAL_API_TOKEN });

describe("POST /internal/accounts/lookup", () => {
  it("returns public profiles by id and by email, never the hash", async () => {
    const hospital = await registerRecruiter(api, "hospital");
    const nurse = await registerNurse(api);

    const byId = await api()
      .post("/internal/accounts/lookup").set(internal())
      .send({ userIds: [hospital.id], nurseIds: [nurse.id] });
    expect(byId.status).toBe(200);
    expect(byId.body.users).toEqual([
      expect.objectContaining({ _id: hospital.id, name: expect.any(String), email: hospital.email, role: "hospital" }),
    ]);
    expect(byId.body.nurses).toEqual([
      expect.objectContaining({ _id: nurse.id, email: nurse.email, verified: false, experience: "fresher" }),
    ]);
    expect(byId.body.users[0].password).toBeUndefined();
    expect(byId.body.nurses[0].password).toBeUndefined();

    const byEmail = await api()
      .post("/internal/accounts/lookup").set(internal())
      .send({ emails: [nurse.email.toUpperCase(), hospital.email] });
    expect(byEmail.body.users.map((u) => u._id)).toEqual([hospital.id]);
    expect(byEmail.body.nurses.map((n) => n._id)).toEqual([nurse.id]);
  });

  it("is invisible without the internal token", async () => {
    expect((await api().post("/internal/accounts/lookup").send({})).status).toBe(404);
    expect((await api().post("/internal/accounts/lookup").set({ "X-Internal-Token": "wrong" }).send({})).status).toBe(404);
  });

  it("validates ids", async () => {
    const res = await api().post("/internal/accounts/lookup").set(internal()).send({ userIds: ["nope"] });
    expect(res.status).toBe(400);
  });
});

describe("blocked-accounts set", () => {
  it("tracks blocks and unblocks for users and nurses", async () => {
    const admin = await createAdmin(api);
    const user = await registerRecruiter(api, "user");
    const nurse = await registerNurse(api);

    await api().put(`/home/block/${user.id}`).set(bearer(admin.token)).send({ block: true });
    await api().put(`/nurse/block/${nurse.id}`).set(bearer(admin.token)).send({ blocked: true });
    expect((await redis.smembers("auth:blocked")).sort()).toEqual([user.id, nurse.id].sort());

    await api().put(`/home/block/${user.id}`).set(bearer(admin.token)).send({ block: false });
    expect(await redis.smembers("auth:blocked")).toEqual([nurse.id]);
  });

  it("is rebuilt from the database at boot", async () => {
    const admin = await createAdmin(api);
    const nurse = await registerNurse(api);
    await api().put(`/nurse/block/${nurse.id}`).set(bearer(admin.token)).send({ blocked: true });

    await redis.del("auth:blocked");
    await redis.sadd("auth:blocked", "64b000000000000000000000"); // stale entry
    await syncBlockedAccounts();
    expect(await redis.smembers("auth:blocked")).toEqual([nurse.id]);
  });
});

describe("payout profile (for the payments service)", () => {
  it("reads and writes a nurse's Stripe account id on the nurse record", async () => {
    const nurse = await registerNurse(api);

    const before = await api().get(`/internal/nurses/${nurse.id}/payout-profile`).set(internal());
    expect(before.status).toBe(200);
    expect(before.body).toEqual({ id: nurse.id, name: expect.any(String), email: nurse.email, stripeAccountId: null });

    await api()
      .put(`/internal/nurses/${nurse.id}/stripe-account`).set(internal())
      .send({ stripeAccountId: "acct_123" }).expect(200);
    const after = await api().get(`/internal/nurses/${nurse.id}/payout-profile`).set(internal());
    expect(after.body.stripeAccountId).toBe("acct_123");
    // Still visible to the nurse's own profile, which the frontend reads.
    expect((await api().get("/nurse/me").set(bearer(nurse.token))).body.data.stripeAccountId).toBe("acct_123");
  });

  it("404s an unknown nurse and needs the internal token", async () => {
    const missing = "64b000000000000000000000";
    expect((await api().get(`/internal/nurses/${missing}/payout-profile`).set(internal())).status).toBe(404);
    expect((await api().put(`/internal/nurses/${missing}/stripe-account`).set(internal()).send({ stripeAccountId: "acct_x" })).status).toBe(404);
    expect((await api().get(`/internal/nurses/${missing}/payout-profile`)).status).toBe(404);
  });
});

describe("POST /internal/jobs/lookup", () => {
  it("returns jobs by id or owner with the public fields only", async () => {
    const hospital = await registerRecruiter(api, "hospital");
    const job = await createJob(api, hospital.token);

    const byId = await api().post("/internal/jobs/lookup").set(internal()).send({ ids: [job._id] });
    expect(byId.status).toBe(200);
    expect(byId.body.jobs).toEqual([
      { _id: job._id, title: job.title, location: job.location, salary: job.salary, date: job.date, user: hospital.id },
    ]);

    const byOwner = await api().post("/internal/jobs/lookup").set(internal()).send({ ownerIds: [hospital.id] });
    expect(byOwner.body.jobs.map((j) => j._id)).toEqual([job._id]);
    expect((await api().post("/internal/jobs/lookup").send({ ids: [job._id] })).status).toBe(404);
  });
});

describe("POST /internal/applications/lookup", () => {
  it("returns applications with job, recruiter and nurse, as shifts used to populate them", async () => {
    const hospital = await registerRecruiter(api, "hospital");
    const nurse = await registerNurse(api);
    const job = await createJob(api, hospital.token);
    const application = (await api().post("/api/application").set(bearer(nurse.token)).send({ jobId: job._id })).body;

    const byId = await api().post("/internal/applications/lookup").set(internal()).send({ ids: [application._id] });
    expect(byId.status).toBe(200);
    const [found] = byId.body.applications;
    expect(found).toMatchObject({
      _id: application._id,
      accepted: "Pending",
      job: { _id: job._id, title: job.title, category: job.category, startingTime: job.startingTime, user: { _id: hospital.id } },
      nurse: { _id: nurse.id, email: nurse.email },
    });
    expect(Object.keys(found.job.user).sort()).toEqual(["_id", "email", "image", "name"].concat(found.job.user.location ? ["location"] : []).sort());
    expect(found.nurse.password).toBeUndefined();

    const byNurse = await api().post("/internal/applications/lookup").set(internal()).send({ nurseIds: [nurse.id] });
    expect(byNurse.body.applications.map((a) => a._id)).toEqual([application._id]);
    expect((await api().post("/internal/applications/lookup").send({ ids: [application._id] })).status).toBe(404);
  });
});
