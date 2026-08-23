import mongoose from "mongoose";

const ConfirmationSchema = new mongoose.Schema(
  {
    notificationdata: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AppliedData",
      required: true,
    },
    confirms: {
      type: String,
      enum: ["Pending", "Accepted", "Rejected"],
      default: "Pending",
    },
    hidden: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const ConfirmationModel = mongoose.model("Confirmation", ConfirmationSchema);

export default ConfirmationModel;
