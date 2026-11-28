/**
 * The identity service's contract with other services: the internal account
 * lookup and the shared blocked-accounts set.
 */
import RedisMock from "ioredis-mock";
import { afterAll, describe, expect, it } from "vitest";
import { setRedis } from "../src/config/redis.js";
import { syncBlockedAccounts } from "../src/modules/internal/blockedAccounts.js";
import { bearer, createAdmin, registerNurse, registerRecruiter, useTestApp } from "./helpers.js";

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
