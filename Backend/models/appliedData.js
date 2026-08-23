import mongoose from "mongoose";
const appliedData = new mongoose.Schema({
  job: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "addjob",
    required: true,
  },
  nurse: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Nurse",
    required: true,
  },
  appliedAt: {
    type: Date,
    default: Date.now,
  },
  disabled: {
    type: Boolean,
    default: true,
    required: true,
  },
  accepted: {
    type: String,
    enum: ["Pending", "Accepted", "Rejected"],
    default: "Pending",
  },
});
const application = mongoose.model("AppliedData", appliedData);
export default application;
