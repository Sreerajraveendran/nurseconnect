import mongoose from "mongoose";

const confirmationSchema = new mongoose.Schema(
  {
    notificationdata: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AppliedData",
      required: true,
      index: true,
    },
    confirms: {
      type: String,
      enum: ["Pending", "Accepted", "Rejected"],
      default: "Pending",
    },
    hidden: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const Confirmation = mongoose.model("Confirmation", confirmationSchema);

export default Confirmation;
