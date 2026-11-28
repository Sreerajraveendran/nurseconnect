import mongoose from "mongoose";

/** `nurse` / `user` are identity-service account ids (see reviews.model.js). */
const complaintSchema = new mongoose.Schema(
  {
    complaint: { type: String, required: true },
    nurse: {
      type: mongoose.Schema.Types.ObjectId,
      required: false,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: false,
      index: true,
    },
    images: { type: [String], default: [] },
    read: { type: Boolean, default: null },
  },
  { timestamps: true },
);

const Complaint = mongoose.model("complaint", complaintSchema);

export default Complaint;
