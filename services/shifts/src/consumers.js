import { logger, subscribeEvents } from "@nurseconnect/common";
import Attendance from "./modules/attendance/attendance.model.js";
import { partiesOf } from "./modules/parties.js";
import { announce } from "./modules/events.js";

/**
 * Marks a shift paid when Stripe confirms its payment (`payment.succeeded`
 * from the payments service, which gets it from the Stripe webhook). This
 * replaces the browser telling us after checkout, which a closed tab could
 * skip and which could be called without paying at all.
 *
 * A named, durable queue: if this service is down when the payment
 * succeeds, the event waits for it instead of being lost.
 */
export const PAYMENT_QUEUE = "shifts.payment-events";

export async function onPaymentSucceeded(event) {
  if (!event.attendance) return "no attendance on payment";

  const record = await Attendance.findById(event.attendance).lean();
  if (!record) {
    logger.warn(`Payment ${event.paymentId} names unknown attendance ${event.attendance}`);
    return "unknown attendance";
  }

  // The payment must be from this shift's hospital to this shift's nurse -
  // a payment cannot mark someone else's shift paid.
  const parties = partiesOf(record);
  if (parties.owner !== String(event.payer) || parties.nurse !== String(event.nurse)) {
    logger.warn(`Payment ${event.paymentId} does not match attendance ${event.attendance}; ignored`);
    return "parties mismatch";
  }

  const { modifiedCount } = await Attendance.updateOne(
    { _id: record._id, payment: { $ne: true } },
    { payment: true },
  );
  if (modifiedCount) await announce("attendance", record._id, parties);
  return modifiedCount ? "marked paid" : "already paid";
}

export function startConsumers() {
  return subscribeEvents(["payment.succeeded"], onPaymentSucceeded, { queue: PAYMENT_QUEUE });
}
