/**
 * Ownership rules for shift records. Each offer, confirmation and attendance
 * record belongs to one application, whose parties are the hospital that
 * posted the job and the nurse who applied. Before these checks, any
 * signed-in account could list every nurse's attendance OTP, answer another
 * nurse's confirmation, or act on another hospital's shifts.
 */
import { beforeEach, describe, expect, it } from "vitest";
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

/** H1 posted a job, N1 applied and got an offer, confirmation and attendance; H2 and N2 are strangers. */
let w;
beforeEach(async () => {
  const [h1, h2, n1, n2, admin] = await Promise.all([
    registerRecruiter(api, "hospital"),
    registerRecruiter(api, "hospital"),
    registerNurse(api),
    registerNurse(api),
    createAdmin(api),
  ]);
  const job = await createJob(api, h1.token);
  const application = await apply(api, n1.token, job._id);
  const offer = (
    await api()
      .post("/notifications/createNotification").set(bearer(h1.token))
      .send({ notificationdata: application._id, description: "Offer", otp: 654321, date: "2026-12-15", accepted: true })
  ).body.data;
  const confirmation = (
    await api().post("/confirmation/decision").set(bearer(h1.token)).send({ notificationdata: application._id, confirms: "Pending" })
  ).body;
  const attendance = (
    await api().post("/attendance/create").set(bearer(h1.token)).send({ attendanceData: offer._id, attendance: true })
  ).body;
  w = { h1, h2, n1, n2, admin, job, application, offer, confirmation, attendance };
});

const ids = (res) => res.body.data.map((item) => item._id);

describe("shift offers (/notifications)", () => {
  it("are listed only to the two parties and admins - nobody else sees the OTP", async () => {
    expect(ids(await api().get("/notifications/getnotifications").set(bearer(w.n1.token)))).toEqual([w.offer._id]);
    expect(ids(await api().get("/notifications/getnotifications").set(bearer(w.h1.token)))).toEqual([w.offer._id]);
    expect(ids(await api().get("/notifications/getnotifications").set(bearer(w.admin.token)))).toContain(w.offer._id);

    expect(ids(await api().get("/notifications/getnotifications").set(bearer(w.n2.token)))).toEqual([]);
    expect(ids(await api().get("/notifications/getnotifications").set(bearer(w.h2.token)))).toEqual([]);
  });

  it("can only be created, marked or reported by their own parties", async () => {
    const offerFrom = (who) =>
      api().post("/notifications/createNotification").set(bearer(who.token))
        .send({ notificationdata: w.application._id, description: "x", otp: 1, date: "2026-12-15" });
    expect((await offerFrom(w.h2)).status).toBe(403);

    expect((await api().patch(`/notifications/${w.offer._id}/read`).set(bearer(w.n2.token)).send({ read: true })).status).toBe(403);
    expect((await api().patch(`/notifications/${w.offer._id}/read`).set(bearer(w.h2.token)).send({ read: true })).status).toBe(403);
    expect((await api().patch(`/notifications/${w.offer._id}/read`).set(bearer(w.n1.token)).send({ read: true })).status).toBe(200);

    expect((await api().put(`/notifications/${w.offer._id}/attendance`).set(bearer(w.h2.token)).send({ attendance: true })).status).toBe(403);
    expect((await api().put(`/notifications/${w.offer._id}/report`).set(bearer(w.h2.token)).send({ report: true })).status).toBe(403);
    expect((await api().put(`/notifications/${w.offer._id}/report`).set(bearer(w.h1.token)).send({ report: true })).status).toBe(200);

    expect((await api().patch("/notifications/64b000000000000000000000/read").set(bearer(w.n1.token)).send({ read: true })).status).toBe(404);
  });
});

describe("confirmations", () => {
  it("are listed only to the two parties", async () => {
    expect(ids(await api().get("/confirmation/allConfirmation").set(bearer(w.n1.token)))).toEqual([w.confirmation._id]);
    expect(ids(await api().get("/confirmation/allConfirmation").set(bearer(w.h1.token)))).toEqual([w.confirmation._id]);
    expect(ids(await api().get("/confirmation/allConfirmation").set(bearer(w.n2.token)))).toEqual([]);
    expect(ids(await api().get("/confirmation/allConfirmation").set(bearer(w.h2.token)))).toEqual([]);
  });

  it("can only be created or answered by the two parties", async () => {
    expect((await api().post("/confirmation/decision").set(bearer(w.h2.token)).send({ notificationdata: w.application._id })).status).toBe(403);
    expect((await api().post("/confirmation/decision").set(bearer(w.n2.token)).send({ notificationdata: w.application._id })).status).toBe(403);

    const answer = (who) => api().patch(`/confirmation/${w.confirmation._id}/update`).set(bearer(who.token)).send({ confirms: "Accepted" });
    expect((await answer(w.n2)).status).toBe(403);
    expect((await answer(w.h2)).status).toBe(403);
    expect((await answer(w.n1)).status).toBe(200);
  });
});

describe("attendance", () => {
  it("is listed and readable only by the two parties", async () => {
    expect(ids(await api().get("/attendance/allAttendance").set(bearer(w.h1.token)))).toEqual([w.attendance._id]);
    expect(ids(await api().get("/attendance/allAttendance").set(bearer(w.n1.token)))).toEqual([w.attendance._id]);
    expect(ids(await api().get("/attendance/allAttendance").set(bearer(w.h2.token)))).toEqual([]);
    expect(ids(await api().get("/attendance/allAttendance").set(bearer(w.n2.token)))).toEqual([]);
    expect(ids(await api().get("/attendance/allAttendance").set(bearer(w.admin.token)))).toContain(w.attendance._id);

    expect((await api().get(`/attendance/${w.attendance._id}`).set(bearer(w.h2.token))).status).toBe(403);
    expect((await api().get(`/attendance/${w.attendance._id}`).set(bearer(w.n2.token))).status).toBe(403);
    expect((await api().get(`/attendance/${w.attendance._id}`).set(bearer(w.n1.token))).status).toBe(200);
    expect((await api().get(`/attendance/${w.attendance._id}`).set(bearer(w.h1.token))).status).toBe(200);
  });

  it("is recorded only by the hospital that posted the job, and marked paid only by a confirmed payment or an admin", async () => {
    expect((await api().post("/attendance/create").set(bearer(w.h2.token)).send({ attendanceData: w.offer._id })).status).toBe(403);
    expect((await api().put(`/attendance/${w.attendance._id}/payment`).set(bearer(w.h2.token)).send({ payment: true })).status).toBe(403);
    // Even the owning hospital cannot mark its own shift paid without paying.
    expect((await api().put(`/attendance/${w.attendance._id}/payment`).set(bearer(w.h1.token)).send({ payment: true })).status).toBe(403);
    expect((await api().put(`/attendance/${w.attendance._id}/payment`).set(bearer(w.admin.token)).send({ payment: true })).status).toBe(200);
    expect((await api().post("/attendance/create").set(bearer(w.h1.token)).send({ attendanceData: "64b000000000000000000000" })).status).toBe(404);
  });
});
