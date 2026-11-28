/**
 * Contract tests for the hiring pipeline, end to end:
 *   job -> application -> notification (shift offer) -> confirmation
 *       -> attendance -> payment, plus Stripe Connect payouts.
 *
 * The nested `populate` shapes asserted here are exactly what the service
 * split has to reproduce from snapshots instead of joins.
 */
import { describe, expect, it } from "vitest";
import { intentStatus } from "./fakes.js";
import {
  apply,
  bearer,
  createAdmin,
  createJob,
  registerNurse,
  registerRecruiter,
  useTestApp,
} from "./helpers.js";

const { api } = useTestApp();

describe("/job", () => {
  it("lets a hospital post; the board is public and populated with the recruiter", async () => {
    const hospital = await registerRecruiter(api, "hospital");
    const job = await createJob(api, hospital.token);
    expect(job.user).toBe(hospital.id);
    expect(job.description).not.toContain("<script>");

    const list = await api().get("/job/alljobs");
    expect(list.status).toBe(200);
    expect(list.body.success).toBe(true);
    expect(list.body.data[0].user).toMatchObject({ _id: hospital.id, name: expect.any(String) });
    expect(list.body.data[0].user.password).toBeUndefined();

    const one = await api().get(`/job/job/${job._id}`);
    expect(one.body.data).toMatchObject({ _id: job._id, user: { _id: hospital.id } });
  });

  it("refuses posting by nurses and plain users", async () => {
    const nurse = await registerNurse(api);
    const user = await registerRecruiter(api, "user");
    expect((await api().post("/job/add").set(bearer(nurse.token)).send({})).status).toBe(403);
    expect((await api().post("/job/add").set(bearer(user.token)).send({})).status).toBe(403);
  });

  it("lets only the owner or an admin hide, and only an admin block", async () => {
    const owner = await registerRecruiter(api, "hospital");
    const other = await registerRecruiter(api, "hospital");
    const admin = await createAdmin(api);
    const job = await createJob(api, owner.token);

    const hide = await api().patch(`/job/${job._id}/hide`).set(bearer(owner.token)).send({ hidden: true });
    expect(hide.status).toBe(200);
    expect(hide.body).toMatchObject({ success: true, data: { hidden: true } });
    expect((await api().patch(`/job/${job._id}/hide`).set(bearer(other.token)).send({ hidden: false })).status)
      .toBe(403);
    expect((await api().patch(`/job/${job._id}/hide`).set(bearer(admin.token)).send({ hidden: false })).status)
      .toBe(200);

    expect((await api().put(`/job/block/${job._id}`).set(bearer(owner.token)).send({ blocked: true })).status)
      .toBe(403);
    const block = await api().put(`/job/block/${job._id}`).set(bearer(admin.token)).send({ blocked: true });
    expect(block.body.data.blocked).toBe(true);
  });
});

describe("/api - applications", () => {
  it("applies as the calling nurse and rejects duplicates", async () => {
    const hospital = await registerRecruiter(api, "hospital");
    const nurse = await registerNurse(api);
    const job = await createJob(api, hospital.token);

    const application = await apply(api, nurse.token, job._id);
    expect(application).toMatchObject({
      accepted: "Pending",
      disabled: true,
      nurse: { _id: nurse.id, name: expect.any(String) },
      job: { _id: job._id, title: job.title },
    });

    const dup = await api().post("/api/application").set(bearer(nurse.token)).send({ jobId: job._id });
    expect(dup.status).toBe(409);
  });

  it("scopes the list to the nurse, and counts per job for staff", async () => {
    const hospital = await registerRecruiter(api, "hospital");
    const a = await registerNurse(api);
    const b = await registerNurse(api);
    const job = await createJob(api, hospital.token);
    await apply(api, a.token, job._id);
    await apply(api, b.token, job._id);

    const mine = await api().get("/api/allapplications").set(bearer(a.token));
    expect(mine.body.data).toHaveLength(1);
    const all = await api().get("/api/allapplications").set(bearer(hospital.token));
    expect(all.body.data).toHaveLength(2);
    expect(all.body.data[0].job.title).toBe(job.title);

    const counts = await api().get("/api/application-counts").set(bearer(hospital.token));
    expect(counts.status).toBe(200);
    expect(counts.body).toEqual([
      expect.objectContaining({ jobId: job._id, jobTitle: job.title, count: 2, user: hospital.id }),
    ]);
    expect((await api().get("/api/application-counts").set(bearer(a.token))).status).toBe(403);
  });

  it("lets only the job owner (or admin) accept or disable", async () => {
    const owner = await registerRecruiter(api, "hospital");
    const other = await registerRecruiter(api, "hospital");
    const nurse = await registerNurse(api);
    const job = await createJob(api, owner.token);
    const application = await apply(api, nurse.token, job._id);

    const accept = await api()
      .patch(`/api/${application._id}/accepted`).set(bearer(owner.token)).send({ accepted: "Accepted" });
    expect(accept.body).toMatchObject({ success: true, data: { accepted: "Accepted" } });

    const foreign = await api()
      .patch(`/api/${application._id}/accepted`).set(bearer(other.token)).send({ accepted: "Rejected" });
    expect(foreign.status).toBe(403);

    const disable = await api()
      .patch(`/api/${application._id}/disabled`).set(bearer(owner.token)).send({ disabled: false });
    expect(disable.body.data.disabled).toBe(false);
  });
});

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

    const paid = await api()
      .put(`/attendance/${attendance.body._id}/payment`).set(bearer(hospital.token)).send({ payment: true });
    expect(paid.body).toMatchObject({ success: true, message: "payment updated", data: { payment: true } });
    expect((await api().put(`/attendance/${attendance.body._id}/payment`).set(bearer(nurse.token)).send({ payment: true })).status)
      .toBe(403);
  });
});

describe("/nursePay and /payment - Stripe", () => {
  it("onboards a nurse once and reuses the connected account", async () => {
    const nurse = await registerNurse(api);
    const first = await api().post("/nursePay/create-account").set(bearer(nurse.token));
    expect(first.status).toBe(200);
    expect(first.body.onboardingUrl).toMatch(/^https:\/\/stripe\.test\/onboard\/acct_/);
    const second = await api().post("/nursePay/create-account").set(bearer(nurse.token));
    expect(second.body.onboardingUrl).toBe(first.body.onboardingUrl);

    const overview = await api().get(`/nursePay/account/${nurse.id}`).set(bearer(nurse.token));
    expect(overview.status).toBe(200);
    expect(overview.body).toMatchObject({ charges_enabled: true, transfers: [] });

    const link = await api().get(`/nursePay/account/${nurse.id}/login-link`).set(bearer(nurse.token));
    expect(link.body.url).toMatch(/^https:\/\/stripe\.test\/login\//);

    const other = await registerNurse(api);
    expect((await api().get(`/nursePay/account/${nurse.id}`).set(bearer(other.token))).status).toBe(403);
    expect((await api().get(`/nursePay/account/${other.id}`).set(bearer(other.token))).status).toBe(404);
  });

  it("creates the fixed-price agreement intent for nurses only", async () => {
    const nurse = await registerNurse(api);
    const res = await api().post("/nursePay/create-payment-intent").set(bearer(nurse.token)).send({ amount: 1 });
    expect(res.body.clientSecret).toMatch(/_secret$/);
    const hospital = await registerRecruiter(api, "hospital");
    expect((await api().post("/nursePay/create-payment-intent").set(bearer(hospital.token))).status).toBe(403);
  });

  it("charges a recruiter, syncs status from Stripe, and scopes history", async () => {
    const { hospital, nurse, job } = await hiredNurse();
    const admin = await createAdmin(api);

    const notOnboarded = await api()
      .post("/payment/create").set(bearer(hospital.token)).send({ nurse: nurse.id, job: job._id, amount: 2500 });
    expect(notOnboarded.status).toBe(400);

    await api().post("/nursePay/create-account").set(bearer(nurse.token));

    const created = await api()
      .post("/payment/create").set(bearer(hospital.token)).send({ nurse: nurse.id, job: job._id, amount: 2500 });
    expect(created.status).toBe(200);
    expect(created.body).toMatchObject({ clientSecret: expect.any(String), paymentId: expect.any(String) });

    const piId = created.body.clientSecret.replace(/_secret$/, "");
    intentStatus.set(piId, "succeeded");

    const synced = await api().put(`/payment/update-status/${created.body.paymentId}`).set(bearer(hospital.token));
    expect(synced.body).toMatchObject({ status: "succeeded", receiptUrl: expect.stringContaining(piId) });

    const hospitalHistory = await api().get("/payment/paymentHistory").set(bearer(hospital.token));
    expect(hospitalHistory.body.data).toHaveLength(1);
    expect(hospitalHistory.body.data[0]).toMatchObject({
      nurse: { _id: nurse.id },
      job: { _id: job._id, title: job.title },
      user: { _id: hospital.id },
    });
    const nurseHistory = await api().get("/payment/paymentHistory").set(bearer(nurse.token));
    expect(nurseHistory.body.data).toHaveLength(1);
    const stranger = await registerRecruiter(api, "user");
    const strangerHistory = await api().get("/payment/paymentHistory").set(bearer(stranger.token));
    expect(strangerHistory.body.data).toHaveLength(0);

    const summary = await api().get("/payment/details").set(bearer(admin.token));
    expect(summary.body).toMatchObject({ success: true, balance: expect.any(Object), charges: expect.any(Object) });
    expect((await api().get("/payment/details").set(bearer(hospital.token))).status).toBe(403);
  });

  it("rejects a payment to an unknown nurse", async () => {
    const hospital = await registerRecruiter(api, "hospital");
    const res = await api()
      .post("/payment/create").set(bearer(hospital.token))
      .send({ nurse: "64b000000000000000000000", amount: 100 });
    expect(res.status).toBe(404);
  });
});
