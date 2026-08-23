import mongoose from "mongoose";
const complaintSchema = new mongoose.Schema(
  {
    complaint: {
      type: String,
      required: true,
    },
    nurse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Nurse",
      required: false,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    images: {
      type: [String],
      default: [],
    },
    read: {
      type: Boolean,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);
const complaintModel = mongoose.model("complaint", complaintSchema);
export default complaintModel;
