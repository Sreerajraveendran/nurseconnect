/**
 * Contract tests for /notifications, /confirmation and /attendance, now
 * served by the shifts service. The test body is the monolith's, unchanged,
 * run through a test-side gateway: the nested shapes (offer -> application ->
 * job -> recruiter, nurse) now come from the jobs internal API and must look
 * exactly as populate() produced them.
 */
import { describe, expect, it } from "vitest";
import {
  apply,
  bearer,
  createAdmin,
  createJob,
  registerNurse,
  registerRecruiter,
  useServices,
} from "./helpers.js";

const { api } = useServices();

/** Builds hospital + nurse + job + application, the root of every shift record. */
async function hiredNurse() {
  const hospital = await registerRecruiter(api, "hospital");
  const nurse = await registerNurse(api);
  const job = await createJob(api, hospital.token);
  const application = await apply(api, nurse.token, job._id);
  return { hospital, nurse, job, application };
}

describe("/notifications, /confirmation, /attendance - shift lifecycle", () => {
  it("runs offer -> confirmation -> attendance with the deep populate shapes", async () => {
    const { hospital, nurse, job, application } = await hiredNurse();

    // Offer
    const created = await api()
      .post("/notifications/createNotification")
      .set(bearer(hospital.token))
      .send({ notificationdata: application._id, description: "Shift on 15 Dec", otp: 1234, date: "2026-12-15" });
    expect(created.status).toBe(201);
    const notification = created.body.data;
    expect((await api().post("/notifications/createNotification").set(bearer(nurse.token)).send({})).status)
      .toBe(403);

    const list = await api().get("/notifications/getnotifications").set(bearer(nurse.token));
    expect(list.body).toMatchObject({ success: true, succes: true });
    expect(list.body.data[0].notificationdata).toMatchObject({
      _id: application._id,
      job: { _id: job._id, user: { _id: hospital.id, name: expect.any(String) } },
      nurse: { _id: nurse.id },
    });

    const read = await api().patch(`/notifications/${notification._id}/read`).set(bearer(nurse.token)).send({ read: true });
    expect(read.body).toMatchObject({ success: true, message: "read updated", data: { read: true } });
    const att = await api()
      .put(`/notifications/${notification._id}/attendance`).set(bearer(hospital.token)).send({ attendance: true });
    expect(att.body).toMatchObject({ message: "attendance updated", data: { attendance: true } });
    const rep = await api()
      .put(`/notifications/${notification._id}/report`).set(bearer(hospital.token)).send({ report: true });
    expect(rep.body).toMatchObject({ message: "report updated", data: { report: true } });

    // Nurse decision
    const decision = await api()
      .post("/confirmation/decision").set(bearer(nurse.token))
      .send({ notificationdata: application._id, confirms: "Accepted" });
    expect(decision.status).toBe(201);
    expect(decision.body).toMatchObject({ confirms: "Accepted", hidden: false });

    const confirmations = await api().get("/confirmation/allConfirmation").set(bearer(hospital.token));
    expect(confirmations.body).toMatchObject({ success: true, succes: true });
    expect(confirmations.body.data[0].notificationdata.job.user._id).toBe(hospital.id);

    const upd = await api()
      .patch(`/confirmation/${decision.body._id}/update`).set(bearer(nurse.token)).send({ hidden: true });
    expect(upd.body).toMatchObject({ success: true, data: { hidden: true }, date: { hidden: true } });
    expect((await api().patch(`/confirmation/${decision.body._id}/update`).set(bearer(nurse.token)).send({})).status)
      .toBe(400);

    // Attendance
    const attendance = await api()
      .post("/attendance/create").set(bearer(hospital.token))
      .send({ attendanceData: notification._id, attendance: true });
    expect(attendance.status).toBe(201);
    expect(attendance.body).toMatchObject({ attendance: true, payment: false });

    const all = await api().get("/attendance/allAttendance").set(bearer(hospital.token));
    expect(all.body.success).toBe(true);
    expect(all.body.data[0].attendanceData.notificationdata).toMatchObject({
      job: { _id: job._id, user: { _id: hospital.id } },
      nurse: { _id: nurse.id },
    });

    const one = await api().get(`/attendance/${attendance.body._id}`).set(bearer(hospital.token));
    expect(one.body.data._id).toBe(attendance.body._id);

    // "Paid" comes from the Stripe webhook; by hand it is an admin-only override.
    const admin = await createAdmin(api);
    const paid = await api()
      .put(`/attendance/${attendance.body._id}/payment`).set(bearer(admin.token)).send({ payment: true });
    expect(paid.body).toMatchObject({ success: true, message: "payment updated", data: { payment: true } });
    expect((await api().put(`/attendance/${attendance.body._id}/payment`).set(bearer(hospital.token)).send({ payment: true })).status)
      .toBe(403);
    expect((await api().put(`/attendance/${attendance.body._id}/payment`).set(bearer(nurse.token)).send({ payment: true })).status)
      .toBe(403);
  });
});

describe("nested nurse fields", () => {
  it("include the Stripe account id on attendance only, as before", async () => {
    const hospital = await registerRecruiter(api, "hospital");
    const nurse = await registerNurse(api);
    const job = await createJob(api, hospital.token);
    const application = await apply(api, nurse.token, job._id);
    await api()
      .put(`/internal/nurses/${nurse.id}/stripe-account`)
      .set({ "X-Internal-Token": process.env.INTERNAL_API_TOKEN })
      .send({ stripeAccountId: "acct_test_123" });
    const offer = await api()
      .post("/notifications/createNotification").set(bearer(hospital.token))
      .send({ notificationdata: application._id, description: "x", otp: 123456, date: "2026-12-15", accepted: true });
    await api().post("/attendance/create").set(bearer(hospital.token)).send({ attendanceData: offer.body.data._id, attendance: true });

    const offers = await api().get("/notifications/getnotifications").set(bearer(hospital.token));
    const offerNurse = offers.body.data[0].notificationdata.nurse;
    expect(Object.keys(offerNurse).every((k) => ["_id", "name", "email", "phone", "image", "verified"].includes(k))).toBe(true);
    expect(offerNurse).not.toHaveProperty("stripeAccountId");

    const attendance = await api().get("/attendance/allAttendance").set(bearer(hospital.token));
    expect(attendance.body.data[0].attendanceData.notificationdata.nurse.stripeAccountId).toBe("acct_test_123");
    // The OTP the hospital checks at attendance is on the offer itself.
    expect(attendance.body.data[0].attendanceData.otp).toBe(123456);
  });
});
