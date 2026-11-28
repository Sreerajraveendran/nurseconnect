/**
 * Contract tests for /payment and /nursePay, now served by the payments
 * service. The expectations are the monolith's, unchanged: account and job
 * details that came from populate() now come from their owners' internal
 * APIs, and the nurse's Stripe account id still lives on the nurse record.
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
  useServices,
} from "./helpers.js";

const { api, monolithApi, paymentsApi } = useServices();

/** Builds hospital + nurse + job + application on the monolith. */
async function hiredNurse() {
  const hospital = await registerRecruiter(monolithApi, "hospital");
  const nurse = await registerNurse(monolithApi);
  const job = await createJob(monolithApi, hospital.token);
  await apply(monolithApi, nurse.token, job._id);
  return { hospital, nurse, job };
}

describe("/nursePay - Stripe Connect payouts", () => {
  it("onboards a nurse once and reuses the connected account", async () => {
    const nurse = await registerNurse(monolithApi);
    const first = await api().post("/nursePay/create-account").set(bearer(nurse.token));
    expect(first.status).toBe(200);
    expect(first.body.onboardingUrl).toMatch(/^https:\/\/stripe\.test\/onboard\/acct_/);
    const second = await api().post("/nursePay/create-account").set(bearer(nurse.token));
    expect(second.body.onboardingUrl).toBe(first.body.onboardingUrl);

    // The account id is stored on the nurse record, where the frontend reads it.
    const me = await monolithApi().get("/nurse/me").set(bearer(nurse.token));
    expect(me.body.data.stripeAccountId).toMatch(/^acct_/);

    const overview = await api().get(`/nursePay/account/${nurse.id}`).set(bearer(nurse.token));
    expect(overview.status).toBe(200);
    expect(overview.body).toMatchObject({ charges_enabled: true, transfers: [] });

    const link = await api().get(`/nursePay/account/${nurse.id}/login-link`).set(bearer(nurse.token));
    expect(link.body.url).toMatch(/^https:\/\/stripe\.test\/login\//);

    const other = await registerNurse(monolithApi);
    expect((await api().get(`/nursePay/account/${nurse.id}`).set(bearer(other.token))).status).toBe(403);
    expect((await api().get(`/nursePay/account/${other.id}`).set(bearer(other.token))).status).toBe(404);
  });

  it("creates the fixed-price agreement intent for nurses only", async () => {
    const nurse = await registerNurse(monolithApi);
    const res = await api().post("/nursePay/create-payment-intent").set(bearer(nurse.token)).send({ amount: 1 });
    expect(res.body.clientSecret).toMatch(/_secret$/);
    const hospital = await registerRecruiter(monolithApi, "hospital");
    expect((await api().post("/nursePay/create-payment-intent").set(bearer(hospital.token))).status).toBe(403);
  });
});

describe("/payment - shift payments", () => {
  it("charges a recruiter, syncs status from Stripe, and scopes history", async () => {
    const { hospital, nurse, job } = await hiredNurse();
    const admin = await createAdmin(monolithApi);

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
      nurse: { _id: nurse.id, name: expect.any(String) },
      job: { _id: job._id, title: job.title, location: job.location, salary: job.salary },
      user: { _id: hospital.id, name: expect.any(String) },
    });
    // Nothing beyond the fields the old populate selected (absent ones, like a
    // nurse with no photo, are omitted - as populate did).
    const onlyFrom = (obj, allowed) => Object.keys(obj).every((key) => allowed.includes(key));
    expect(onlyFrom(hospitalHistory.body.data[0].nurse, ["_id", "email", "image", "name"])).toBe(true);
    expect(Object.keys(hospitalHistory.body.data[0].job).sort()).toEqual(["_id", "date", "location", "salary", "title"]);
    expect(Object.keys(hospitalHistory.body.data[0].user).sort()).toEqual(["_id", "email", "image", "name"]);

    const nurseHistory = await api().get("/payment/paymentHistory").set(bearer(nurse.token));
    expect(nurseHistory.body.data).toHaveLength(1);
    const stranger = await registerRecruiter(monolithApi, "user");
    const strangerHistory = await api().get("/payment/paymentHistory").set(bearer(stranger.token));
    expect(strangerHistory.body.data).toHaveLength(0);

    const summary = await api().get("/payment/details").set(bearer(admin.token));
    expect(summary.body).toMatchObject({ success: true, balance: expect.any(Object), charges: expect.any(Object) });
    expect((await api().get("/payment/details").set(bearer(hospital.token))).status).toBe(403);
  });

  it("lets only the payer, the paid nurse or an admin sync a payment", async () => {
    const { hospital, nurse, job } = await hiredNurse();
    const [stranger, admin] = await Promise.all([registerRecruiter(monolithApi, "hospital"), createAdmin(monolithApi)]);
    await api().post("/nursePay/create-account").set(bearer(nurse.token));
    const { paymentId } = (
      await api().post("/payment/create").set(bearer(hospital.token)).send({ nurse: nurse.id, job: job._id, amount: 100 })
    ).body;

    const sync = async (who) => (await api().put(`/payment/update-status/${paymentId}`).set(bearer(who.token))).status;
    expect(await sync(stranger)).toBe(403);
    expect(await sync(hospital)).toBe(200);
    expect(await sync(nurse)).toBe(200);
    expect(await sync(admin)).toBe(200);
  });

  it("rejects a payment to an unknown nurse", async () => {
    const hospital = await registerRecruiter(monolithApi, "hospital");
    const res = await api()
      .post("/payment/create").set(bearer(hospital.token))
      .send({ nurse: "64b000000000000000000000", amount: 100 });
    expect(res.status).toBe(404);
  });

  it("requires a valid token", async () => {
    expect((await api().get("/payment/paymentHistory")).status).toBe(401);
    expect((await api().get("/healthz")).body.status).toBe("ok");
    expect((await paymentsApi().get("/job/alljobs")).status).toBe(404); // not this service's route
  });
});
