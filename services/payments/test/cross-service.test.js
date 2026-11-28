/**
 * Behaviour that exists because payments is a separate service: blocked
 * accounts enforced through the shared Redis set, and clean failure when the
 * monolith (identity / jobs) cannot be reached. Plus the one-off migration.
 */
import mongoose from "mongoose";
import RedisMock from "ioredis-mock";
import { afterAll, describe, expect, it } from "vitest";
import { setRedis } from "@nurseconnect/common";
import { migrate } from "../src/scripts/migrateFromMonolith.js";
import { bearer, createAdmin, registerNurse, registerRecruiter, useServices } from "./helpers.js";

const redis = new RedisMock();
setRedis(redis);
afterAll(() => setRedis(null));

const { api, monolithApi, stopMonolith } = useServices();

describe("blocked accounts", () => {
  it("are refused by payments as soon as identity blocks them", async () => {
    const admin = await createAdmin(monolithApi);
    const hospital = await registerRecruiter(monolithApi, "hospital");
    expect((await api().get("/payment/paymentHistory").set(bearer(hospital.token))).status).toBe(200);

    await monolithApi().put(`/home/block/${hospital.id}`).set(bearer(admin.token)).send({ block: true });
    expect((await api().get("/payment/paymentHistory").set(bearer(hospital.token))).status).toBe(403);
  });
});

describe("migrateFromMonolith", () => {
  it("copies the payments collection with its ids, idempotently", async () => {
    const source = mongoose.connection.client.db("portal_migration_src");
    const id = new mongoose.Types.ObjectId();
    await source.collection("payments").insertOne({ _id: id, amount: 100, paymentIntentId: "pi_x" });
    await source.collection("nurses").insertOne({ email: "not-copied@example.test" });

    const base = mongoose.connection.client.options.hosts[0];
    const uri = (db) => `mongodb://${base.host}:${base.port}/${db}`;
    expect(await migrate({ sourceUri: uri("portal_migration_src"), targetUri: uri("nc_payments_test"), dryRun: true }))
      .toEqual({ payments: 1 });
    await migrate({ sourceUri: uri("portal_migration_src"), targetUri: uri("nc_payments_test") });
    await migrate({ sourceUri: uri("portal_migration_src"), targetUri: uri("nc_payments_test") });

    const target = mongoose.connection.client.db("nc_payments_test");
    expect(await target.collection("payments").countDocuments()).toBe(1);
    expect(await target.collection("payments").findOne({ _id: id })).toMatchObject({ amount: 100 });
    expect(await target.collection("nurses").countDocuments()).toBe(0);
  });
});

describe("monolith unavailable", () => {
  // Kept last: it stops the monolith.
  it("answers 503 where account or job details are needed", async () => {
    const hospital = await registerRecruiter(monolithApi, "hospital");
    const nurse = await registerNurse(monolithApi);
    await stopMonolith();

    const create = await api()
      .post("/payment/create").set(bearer(hospital.token)).send({ nurse: nurse.id, amount: 100 });
    expect(create.status).toBe(503);
    expect(create.body).toEqual({ success: false, message: "The identity service is unavailable" });

    // History with no records needs no lookups and still answers.
    expect((await api().get("/payment/paymentHistory").set(bearer(hospital.token))).status).toBe(200);
  });
});
