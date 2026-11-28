import mongoose from "mongoose";

/**
 * `user` (the payer), `nurse` and `job` are ids of records other services own
 * (identity and jobs). There is no `ref`: they live in other databases, and
 * responses attach their details through the internal clients instead.
 */
const paymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    job: { type: mongoose.Schema.Types.ObjectId },
    nurse: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    amount: { type: Number, required: true },
    currency: { type: String, default: "inr" },
    paymentIntentId: { type: String, required: true, unique: true },
    status: {
      type: String,
      enum: ["processing", "succeeded", "failed"],
      default: "processing",
      index: true,
    },
    receiptUrl: { type: String },
  },
  { timestamps: true },
);

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
