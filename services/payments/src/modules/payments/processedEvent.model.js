import mongoose from "mongoose";

/**
 * Stripe event ids already applied. Stripe delivers at least once and
 * retries for up to three days, so the webhook records each event and skips
 * one it has seen. Kept 30 days, well past Stripe's retry window.
 */
const processedEventSchema = new mongoose.Schema({
  _id: { type: String }, // the Stripe event id, e.g. "evt_..."
  type: { type: String, required: true },
  processedAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 30 },
});

const ProcessedEvent = mongoose.model("ProcessedStripeEvent", processedEventSchema);

export default ProcessedEvent;
