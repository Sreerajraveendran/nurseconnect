/**
 * Realtime groundwork in shifts: every record stores its two parties, and
 * every change is announced on the event bus for the realtime service.
 */
import mongoose from "mongoose";
import { describe, expect, it } from "vitest";
import { resetEvents, subscribeEvents } from "@nurseconnect/common";
import { backfillParties } from "../src/scripts/backfillParties.js";
import { apply, bearer, createAdmin, createJob, registerNurse, registerRecruiter, useServices } from "./helpers.js";

const { api } = useServices();

async function hired() {
  const hospital = await registerRecruiter(api, "hospital");
  const nurse = await registerNurse(api);
  const job = await createJob(api, hospital.token);
  const application = await apply(api, nurse.token, job._id);
  return { hospital, nurse, application };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

describe("shift events", () => {
  it("announces every create and update to the two parties", async () => {
    resetEvents();
    const events = [];
    await subscribeEvents(["shift.*"], (event) => events.push(event));
    const { hospital, nurse, application } = await hired();
    const parties = { nurse: nurse.id, owner: hospital.id };

    const offer = (await api().post("/notifications/createNotification").set(bearer(hospital.token))
      .send({ notificationdata: application._id, description: "x", otp: 111111, date: "2026-12-15", accepted: true })).body.data;
    expect(offer).toMatchObject(parties);
    await api().patch(`/notifications/${offer._id}/read`).set(bearer(nurse.token)).send({ read: true });
    const confirmation = (await api().post("/confirmation/decision").set(bearer(hospital.token))
      .send({ notificationdata: application._id, confirms: "Pending" })).body;
    await api().patch(`/confirmation/${confirmation._id}/update`).set(bearer(nurse.token)).send({ confirms: "Accepted" });
    const attendance = (await api().post("/attendance/create").set(bearer(hospital.token))
      .send({ attendanceData: offer._id, attendance: true })).body;
    expect(attendance).toMatchObject(parties);
    const admin = await createAdmin(api);
    await api().put(`/attendance/${attendance._id}/payment`).set(bearer(admin.token)).send({ payment: true });
    await settle();

    expect(events.map((e) => e.type)).toEqual([
      "shift.offer", "shift.offer", "shift.confirmation", "shift.confirmation", "shift.attendance", "shift.attendance",
    ]);
    for (const event of events) expect(event).toMatchObject({ ...parties, id: expect.any(String), at: expect.any(String) });
  });

  it("announces nothing when access is refused", async () => {
    resetEvents();
    const events = [];
    await subscribeEvents(["#"], (event) => events.push(event));
    const { application } = await hired();
    const stranger = await registerRecruiter(api, "hospital");
    await api().post("/notifications/createNotification").set(bearer(stranger.token))
      .send({ notificationdata: application._id, description: "x", otp: 1, date: "2026-12-15" });
    await settle();
    expect(events.filter((e) => e.type.startsWith("shift."))).toEqual([]);
  });
});

describe("backfillParties", () => {
  it("fills nurse and owner on records created before they were stored", async () => {
    const { hospital, nurse, application } = await hired();
    // Simulate legacy records: written without parties.
    const db = mongoose.connection.db;
    const { insertedId: offerId } = await db.collection("notifications").insertOne({
      notificationdata: new mongoose.Types.ObjectId(application._id), description: "old", otp: 1, date: new Date(), accepted: true,
    });
    await db.collection("confirmations").insertOne({ notificationdata: new mongoose.Types.ObjectId(application._id), confirms: "Pending" });
    await db.collection("attendances").insertOne({ attendanceData: offerId, attendance: true, payment: false });

    // Legacy records are still access-checked correctly before the backfill...
    expect((await api().patch(`/notifications/${offerId}/read`).set(bearer(nurse.token)).send({ read: true })).status).toBe(200);

    const report = await backfillParties();
    expect(report).toEqual({
      notifications: { updated: 1, unresolved: 0 },
      confirmations: { updated: 1, unresolved: 0 },
      attendances: { updated: 1, unresolved: 0 },
    });
    for (const c of ["notifications", "confirmations", "attendances"]) {
      const doc = await db.collection(c).findOne({});
      expect(String(doc.nurse)).toBe(nurse.id);
      expect(String(doc.owner)).toBe(hospital.id);
    }
    // ...and listed through the local scoping after it.
    const listed = await api().get("/notifications/getnotifications").set(bearer(hospital.token));
    expect(listed.body.data.map((n) => n._id)).toContain(String(offerId));
    expect(await backfillParties()).toEqual({
      notifications: { updated: 0, unresolved: 0 },
      confirmations: { updated: 0, unresolved: 0 },
      attendances: { updated: 0, unresolved: 0 },
    });
  });
});
