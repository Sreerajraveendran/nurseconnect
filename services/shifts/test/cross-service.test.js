/**
 * Behaviour that exists because shifts is a separate service: blocked
 * accounts via the shared Redis set, a clean 503 when the jobs module is
 * unreachable, and the one-off migration.
 */
import mongoose from "mongoose";
import RedisMock from "ioredis-mock";
import { afterAll, describe, expect, it } from "vitest";
import { setRedis } from "@nurseconnect/common";
import { migrate } from "../src/scripts/migrateFromMonolith.js";
import { apply, bearer, createAdmin, createJob, registerNurse, registerRecruiter, useServices } from "./helpers.js";

const redis = new RedisMock();
setRedis(redis);
afterAll(() => setRedis(null));

const { api, shiftsApi, stopMonolith } = useServices();

describe("blocked accounts", () => {
  it("are refused by shifts as soon as identity blocks them", async () => {
    const admin = await createAdmin(api);
    const nurse = await registerNurse(api);
    expect((await shiftsApi().get("/notifications/getnotifications").set(bearer(nurse.token))).status).toBe(200);

    await api().put(`/nurse/block/${nurse.id}`).set(bearer(admin.token)).send({ blocked: true });
    expect((await shiftsApi().get("/notifications/getnotifications").set(bearer(nurse.token))).status).toBe(403);
  });
});

describe("migrateFromMonolith", () => {
  it("copies offers, confirmations and attendance with their ids, idempotently", async () => {
    const source = mongoose.connection.client.db("portal_shifts_src");
    const id = new mongoose.Types.ObjectId();
    await source.collection("notifications").insertOne({ _id: id, otp: 123456 });
    await source.collection("confirmations").insertOne({ confirms: "Pending" });
    await source.collection("attendances").insertOne({ attendanceData: id });
    await source.collection("applieddatas").insertOne({ accepted: "Pending" });

    const base = mongoose.connection.client.options.hosts[0];
    const uri = (db) => `mongodb://${base.host}:${base.port}/${db}`;
    expect(await migrate({ sourceUri: uri("portal_shifts_src"), targetUri: uri("nc_shifts_test"), dryRun: true }))
      .toEqual({ notifications: 1, confirmations: 1, attendances: 1 });
    await migrate({ sourceUri: uri("portal_shifts_src"), targetUri: uri("nc_shifts_test") });
    await migrate({ sourceUri: uri("portal_shifts_src"), targetUri: uri("nc_shifts_test") });

    const target = mongoose.connection.client.db("nc_shifts_test");
    expect(await target.collection("notifications").findOne({ _id: id })).toMatchObject({ otp: 123456 });
    expect(await target.collection("attendances").countDocuments()).toBe(1);
    expect(await target.collection("applieddatas").countDocuments()).toBe(0);
  });
});

describe("jobs module unavailable", () => {
  // Kept last: it stops the monolith.
  it("answers 503 on lists that need application details", async () => {
    const hospital = await registerRecruiter(api, "hospital");
    const nurse = await registerNurse(api);
    const job = await createJob(api, hospital.token);
    const application = await apply(api, nurse.token, job._id);
    await shiftsApi()
      .post("/notifications/createNotification").set(bearer(hospital.token))
      .send({ notificationdata: application._id, description: "x", otp: 111111, date: "2026-12-15" });

    await stopMonolith();

    const list = await shiftsApi().get("/notifications/getnotifications").set(bearer(hospital.token));
    expect(list.status).toBe(503);
    expect(list.body).toEqual({ success: false, message: "The jobs service is unavailable" });
  });
});
