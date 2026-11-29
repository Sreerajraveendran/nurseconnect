import stripe from "../../config/stripe.js";
import Payment from "./payments.model.js";
import { findPayoutProfile, nursesById, usersById } from "../../clients/identity.js";
import { jobsById } from "../../clients/jobs.js";
import { ApiError, attachRefs, publishEvent, ROLES } from "@nurseconnect/common";

/**
 * Creates the Stripe PaymentIntent and its local record.
 *
 * `payerId` comes from the authenticated caller rather than the request body,
 * so a payment can only ever be attributed to the account that initiated it.
 */
export async function createIntent({ payerId, job, nurse, attendance, amount, currency = "inr" }) {
  const nurseData = await findPayoutProfile(nurse);
  if (!nurseData) throw ApiError.notFound("Nurse not found");
  if (!nurseData.stripeAccountId) {
    throw ApiError.badRequest("This nurse has not connected a payout account yet");
  }

  const account = await stripe.accounts.retrieve(nurseData.stripeAccountId);
  if (!account.charges_enabled) {
    throw ApiError.badRequest(
      "The nurse's payout account is not yet approved to receive payments",
    );
  }

  const paymentIntent = await stripe.paymentIntents.create({
    // Stripe works in the smallest currency unit; round to avoid float drift.
    amount: Math.round(amount * 100),
    currency,
    automatic_payment_methods: { enabled: true },
    transfer_data: { destination: nurseData.stripeAccountId },
    description: `Payment to nurse ${nurseData.name}${job ? ` for job ${job}` : ""}`,
    metadata: {
      // Lets the webhook tell a shift payment from the agreement fee.
      purpose: "shift",
      payerId: String(payerId),
      nurseId: String(nurse),
      jobId: String(job ?? ""),
      attendanceId: String(attendance ?? ""),
    },
  });

  const payment = await Payment.create({
    user: payerId,
    job,
    nurse,
    attendance,
    amount,
    currency,
    paymentIntentId: paymentIntent.id,
    status: "processing",
  });

  return { clientSecret: paymentIntent.client_secret, paymentId: payment._id };
}

const STATUS_BY_INTENT = {
  succeeded: "succeeded",
  processing: "processing",
  requires_payment_method: "failed",
  requires_action: "processing",
  requires_confirmation: "processing",
  requires_capture: "processing",
  canceled: "failed",
};

/**
 * Tells the other services a payment changed state. `payment.succeeded` is
 * how the paid shift gets marked paid (shifts listens for it); it carries
 * ids only.
 */
function announce(payment, outcome) {
  return publishEvent(`payment.${outcome}`, {
    paymentId: String(payment._id),
    attendance: payment.attendance ? String(payment.attendance) : null,
    payer: String(payment.user),
    nurse: String(payment.nurse),
    job: payment.job ? String(payment.job) : null,
    amount: payment.amount,
    currency: payment.currency,
  });
}

/**
 * Re-reads the PaymentIntent from Stripe and stores its status and receipt.
 * The single place a payment changes state - used by the webhook and by the
 * manual sync - and it announces only real transitions, so a webhook and a
 * sync arriving for the same payment publish `payment.succeeded` once.
 */
export async function refreshFromStripe(payment) {
  const intent = await stripe.paymentIntents.retrieve(payment.paymentIntentId, {
    expand: ["latest_charge"],
  });

  const before = payment.status;
  let status = STATUS_BY_INTENT[intent.status] ?? "processing";
  if (intent.latest_charge?.refunded) status = "refunded";

  // Conditional update: only the caller that actually moves the status sees
  // the transition (guards against a concurrent webhook + sync).
  const updated = await Payment.findOneAndUpdate(
    { _id: payment._id, status: before },
    { status, receiptUrl: intent.latest_charge?.receipt_url ?? payment.receiptUrl },
    { new: true },
  );
  if (!updated) return Payment.findById(payment._id);

  if (status !== before && ["succeeded", "failed", "refunded"].includes(status)) {
    await announce(updated, status);
  }
  return updated;
}

/**
 * Manual reconcile, kept as a fallback to the webhook: re-reads the status
 * from Stripe rather than trusting the client.
 */
export async function syncStatus(paymentId, principal) {
  const payment = await Payment.findById(paymentId);
  if (!payment) throw ApiError.notFound("Payment not found");

  const isParty = [String(payment.user), String(payment.nurse)].includes(String(principal?.id));
  if (principal && principal.role !== ROLES.ADMIN && !isParty) throw ApiError.forbidden();

  return refreshFromStripe(payment);
}

export async function history({ userId, nurseId } = {}) {
  const filter = {};
  if (userId) filter.user = userId;
  if (nurseId) filter.nurse = nurseId;

  const payments = await Payment.find(filter).sort({ createdAt: -1 });
  // Same fields the monolith's populate() selected, from their owners.
  return attachRefs(payments, [
    { path: "nurse", select: "name email image", load: nursesById },
    { path: "job", select: "title location salary date", load: jobsById },
    { path: "user", select: "name email image", load: usersById },
  ]);
}

/** Platform-wide Stripe figures for the admin dashboard. */
export async function platformSummary() {
  const [balance, charges, balanceTransactions, payouts, paymentIntents] =
    await Promise.all([
      stripe.balance.retrieve(),
      stripe.charges.list({ limit: 100 }),
      stripe.balanceTransactions.list({ limit: 100 }),
      stripe.payouts.list({ limit: 100 }),
      stripe.paymentIntents.list({ limit: 100 }),
    ]);

  return { balance, charges, balanceTransactions, payouts, paymentIntents };
}
