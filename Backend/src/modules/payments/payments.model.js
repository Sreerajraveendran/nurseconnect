import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    job: { type: mongoose.Schema.Types.ObjectId, ref: "addjob" },
    nurse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Nurse",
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
