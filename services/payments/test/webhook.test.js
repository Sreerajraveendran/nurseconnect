/**
 * The Stripe webhook, end to end: Stripe's signed event reaches payments,
 * which records the outcome and publishes it; shifts marks the shift paid and
 * identity sets the agreement - with no browser involved. Signatures are
 * produced and verified by the real Stripe library; only Stripe's API is faked.
 */
import Stripe from "stripe";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { resetEvents, subscribeEvents } from "@nurseconnect/common";
import { intentStatus, refundedIntents } from "./fakes.js";
import { apply, bearer, createJob, registerNurse, registerRecruiter } from "../../identity/test/helpers.js";
import { useSystem } from "../../../test-support/system.js";

const { api } = useSystem(["jobs", "shifts", "payments"]);
const signer = new Stripe("sk_test_unused").webhooks;

let events;
beforeAll(async () => {
  resetEvents();
  // The real consumers, on the shared in-process bus.
  await (await import("../../shifts/src/consumers.js")).startConsumers();
  await (await import("../../identity/src/consumers.js")).startConsumers();
  await subscribeEvents(["payment.*", "agreement.*"], (event) => events.push(event));
});
beforeEach(() => {
  events = [];
});

const settle = () => new Promise((resolve) => setTimeout(resolve, 100));
let seq = 0;

/** Sends `object` as a Stripe event of `type`, signed like Stripe signs it. */
function deliver(type, object, { id = `evt_test_${++seq}`, secret = process.env.STRIPE_WEBHOOK_SECRET, tamper } = {}) {
  const payload = JSON.stringify({ id, object: "event", type, data: { object } });
  const header = signer.generateTestHeaderString({ payload, secret });
  return api()
    .post("/payment/webhook")
    .set("Content-Type", "application/json")
    .set("Stripe-Signature", header)
    .send(tamper ? payload.replace(type, "payment_intent.canceled") : payload);
}

/** Hospital + onboarded nurse + recorded attendance, ready to be paid for. */
async function shiftToPay() {
  const hospital = await registerRecruiter(api, "hospital");
  const nurse = await registerNurse(api);
  const job = await createJob(api, hospital.token);
  const application = await apply(api, nurse.token, job._id);
  const offer = (await api().post("/notifications/createNotification").set(bearer(hospital.token))
    .send({ notificationdata: application._id, description: "Offer", otp: 123456, date: "2026-12-15", accepted: true })).body.data;
  const attendance = (await api().post("/attendance/create").set(bearer(hospital.token))
    .send({ attendanceData: offer._id, attendance: true })).body;
  await api().post("/nursePay/create-account").set(bearer(nurse.token));
  return { hospital, nurse, job, attendance };
}

async function pay(payer, nurse, job, attendance) {
  const { body } = await api().post("/payment/create").set(bearer(payer.token))
    .send({ nurse: nurse.id, job: job._id, attendance: attendance._id, amount: 1500 });
  return { paymentId: body.paymentId, intentId: body.clientSecret.replace(/_secret$/, "") };
}

const attendanceOf = async (who, id) => (await api().get(`/attendance/${id}`).set(bearer(who.token))).body.data;

describe("POST /payment/webhook", () => {
  it("marks the payment succeeded and the shift paid - no browser involved - exactly once", async () => {
    const { hospital, nurse, job, attendance } = await shiftToPay();
    const { paymentId, intentId } = await pay(hospital, nurse, job, attendance);
    expect((await attendanceOf(hospital, attendance._id)).payment).toBe(false);

    intentStatus.set(intentId, "succeeded");
    const event = { id: intentId, object: "payment_intent", status: "succeeded", metadata: { purpose: "shift" } };
    const res = await deliver("payment_intent.succeeded", event, { id: "evt_once" });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ received: true });
    await settle();

    const history = (await api().get("/payment/paymentHistory").set(bearer(hospital.token))).body.data;
    expect(history.find((p) => p._id === paymentId)).toMatchObject({ status: "succeeded", receiptUrl: expect.stringContaining(intentId) });
    expect((await attendanceOf(hospital, attendance._id)).payment).toBe(true);
    expect(events.filter((e) => e.type === "payment.succeeded")).toEqual([
      expect.objectContaining({ paymentId, attendance: attendance._id, payer: hospital.id, nurse: nurse.id }),
    ]);

    // Stripe retries: the same event is acknowledged and not applied again.
    const replay = await deliver("payment_intent.succeeded", event, { id: "evt_once" });
    expect(replay.body).toEqual({ received: true, duplicate: true });
    // A manual sync afterwards does not announce the success a second time.
    await api().put(`/payment/update-status/${paymentId}`).set(bearer(hospital.token));
    await settle();
    expect(events.filter((e) => e.type === "payment.succeeded")).toHaveLength(1);
  });

  it("rejects unsigned, wrongly signed and tampered requests", async () => {
    const object = { id: "pi_x", status: "succeeded", metadata: {} };
    const unsigned = await api().post("/payment/webhook").set("Content-Type", "application/json")
      .send(JSON.stringify({ id: "evt_u", type: "payment_intent.succeeded", data: { object } }));
    expect(unsigned.status).toBe(400);
    expect((await deliver("payment_intent.succeeded", object, { secret: "whsec_wrong" })).status).toBe(400);
    expect((await deliver("payment_intent.succeeded", object, { tamper: true })).status).toBe(400);
  });

  it("will not mark another hospital's shift paid", async () => {
    const { nurse, job, attendance, hospital } = await shiftToPay();
    const stranger = await registerRecruiter(api, "hospital");
    // A stranger pays the same nurse but names someone else's attendance.
    const { intentId } = await pay(stranger, nurse, job, attendance);
    intentStatus.set(intentId, "succeeded");
    await deliver("payment_intent.succeeded", { id: intentId, status: "succeeded", metadata: { purpose: "shift" } });
    await settle();
    expect((await attendanceOf(hospital, attendance._id)).payment).toBe(false);
  });

  it("records refunds", async () => {
    const { hospital, nurse, job, attendance } = await shiftToPay();
    const { paymentId, intentId } = await pay(hospital, nurse, job, attendance);
    intentStatus.set(intentId, "succeeded");
    refundedIntents.add(intentId);
    await deliver("charge.refunded", { id: "ch_1", object: "charge", payment_intent: intentId, refunded: true });
    await settle();
    const history = (await api().get("/payment/paymentHistory").set(bearer(hospital.token))).body.data;
    expect(history.find((p) => p._id === paymentId).status).toBe("refunded");
    expect(events.map((e) => e.type)).toContain("payment.refunded");
  });

  it("sets the nurse's agreement when the agreement fee succeeds", async () => {
    const nurse = await registerNurse(api);
    const { body } = await api().post("/nursePay/create-payment-intent").set(bearer(nurse.token));
    const intentId = body.clientSecret.replace(/_secret$/, "");
    expect((await api().get("/nurse/me").set(bearer(nurse.token))).body.data.agreement).toBe(false);

    await deliver("payment_intent.succeeded", {
      id: intentId, status: "succeeded", metadata: { purpose: "agreement", nurseId: nurse.id },
    });
    await settle();
    expect((await api().get("/nurse/me").set(bearer(nurse.token))).body.data.agreement).toBe(true);
    expect(events).toContainEqual(expect.objectContaining({ type: "agreement.paid", nurse: nurse.id }));
  });

  it("confirms the agreement fee with Stripe when no webhook arrives (fallback)", async () => {
    const nurse = await registerNurse(api);
    const other = await registerNurse(api);
    const intentId = (await api().post("/nursePay/create-payment-intent").set(bearer(nurse.token))).body.clientSecret.replace(/_secret$/, "");
    const confirm = (who) => api().post("/nursePay/agreement/confirm").set(bearer(who.token)).send({ paymentIntentId: intentId });

    // Not paid yet: nothing is set.
    expect((await confirm(nurse)).body).toEqual({ confirmed: false, status: "requires_payment_method" });

    intentStatus.set(intentId, "succeeded");
    // Someone else's payment cannot set your agreement.
    expect((await confirm(other)).status).toBe(403);
    expect((await confirm(nurse)).body).toEqual({ confirmed: true, status: "succeeded" });
    await settle();
    expect((await api().get("/nurse/me").set(bearer(nurse.token))).body.data.agreement).toBe(true);
    expect((await api().get("/nurse/me").set(bearer(other.token))).body.data.agreement).toBe(false);
  });

  it("acknowledges event types it does not act on", async () => {
    const res = await deliver("customer.created", { id: "cus_1", object: "customer" });
    expect(res.status).toBe(200);
  });
});
