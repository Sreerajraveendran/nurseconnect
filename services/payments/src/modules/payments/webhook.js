import express, { Router } from "express";
import Stripe from "stripe";
import { ApiError, asyncHandler, logger, publishEvent } from "@nurseconnect/common";
import env from "../../config/env.js";
import Payment from "./payments.model.js";
import ProcessedEvent from "./processedEvent.model.js";
import { refreshFromStripe } from "./payments.service.js";

/**
 * POST /payment/webhook - Stripe tells this service what happened to money,
 * whether or not the payer's browser is still open.
 *
 * Before this, a payment was only marked succeeded (and its shift paid) if
 * the browser reported back - a closed tab or a slow method (UPI, net
 * banking, 3-D Secure) left it "processing" for good - and the paid flags
 * could be set without paying at all.
 *
 * Every request is verified against STRIPE_WEBHOOK_SECRET over the raw body;
 * anything unsigned or tampered with is rejected. Each event is applied once.
 */
const verifier = new Stripe(env.STRIPE_SECRET_KEY).webhooks;

/** Event types acted on; everything else is acknowledged and ignored. */
const HANDLERS = {
  "payment_intent.succeeded": onIntent,
  "payment_intent.payment_failed": onIntent,
  "payment_intent.canceled": onIntent,
  "payment_intent.processing": onIntent,
  "charge.refunded": onRefund,
  "account.updated": onAccountUpdated,
};

async function onIntent(intent) {
  // The platform agreement fee has no payment record: identity sets the
  // nurse's agreement flag from this event.
  if (intent.metadata?.purpose === "agreement") {
    if (intent.status === "succeeded" && intent.metadata.nurseId) {
      await publishEvent("agreement.paid", { nurse: intent.metadata.nurseId, paymentIntentId: intent.id });
      return "agreement.paid";
    }
    return "agreement (not succeeded)";
  }

  const payment = await Payment.findOne({ paymentIntentId: intent.id });
  if (!payment) return "unknown payment intent";
  const updated = await refreshFromStripe(payment);
  return `payment ${updated.status}`;
}

async function onRefund(charge) {
  if (!charge.payment_intent) return "refund without intent";
  const payment = await Payment.findOne({ paymentIntentId: String(charge.payment_intent) });
  if (!payment) return "unknown payment intent";
  const updated = await refreshFromStripe(payment);
  return `payment ${updated.status}`;
}

async function onAccountUpdated(account) {
  // A nurse's Connect account became (or stopped being) able to take money.
  await publishEvent("payout.account_updated", {
    stripeAccountId: account.id,
    nurse: account.metadata?.nurseId ?? null,
    chargesEnabled: Boolean(account.charges_enabled),
    payoutsEnabled: Boolean(account.payouts_enabled),
  });
  return "account update announced";
}

const router = Router();

router.post(
  "/payment/webhook",
  // The signature covers the exact bytes Stripe sent - no JSON parsing first.
  express.raw({ type: "*/*", limit: "1mb" }),
  asyncHandler(async (req, res) => {
    if (!env.STRIPE_WEBHOOK_SECRET) {
      throw ApiError.serviceUnavailable("Stripe webhook is not configured");
    }

    let event;
    try {
      event = verifier.constructEvent(req.body, req.headers["stripe-signature"], env.STRIPE_WEBHOOK_SECRET);
    } catch (error) {
      logger.warn(`Rejected Stripe webhook: ${error.message}`);
      throw ApiError.badRequest("Invalid Stripe signature");
    }

    if (await ProcessedEvent.exists({ _id: event.id })) {
      return res.status(200).json({ received: true, duplicate: true });
    }

    const handler = HANDLERS[event.type];
    // A failure here answers 500, so Stripe retries the event later.
    const outcome = handler ? await handler(event.data.object) : "ignored";
    await ProcessedEvent.create({ _id: event.id, type: event.type }).catch((error) => {
      if (error?.code !== 11000) throw error; // a concurrent delivery got there first
    });

    logger.info(`Stripe ${event.type} ${event.id}: ${outcome}`);
    return res.status(200).json({ received: true });
  }),
);

export default router;
