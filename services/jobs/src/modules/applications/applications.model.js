import mongoose from "mongoose";

const applicationSchema = new mongoose.Schema({
  job: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "addjob",
    required: true,
    index: true,
  },
  // Identity-service account id (another database) - see jobs.model.js.
  nurse: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    index: true,
  },
  appliedAt: { type: Date, default: Date.now },
  disabled: { type: Boolean, default: true, required: true },
  accepted: {
    type: String,
    enum: ["Pending", "Accepted", "Rejected"],
    default: "Pending",
  },
});

// One application per nurse per job - previously nothing stopped duplicates.
applicationSchema.index({ job: 1, nurse: 1 }, { unique: true });

const Application = mongoose.model("AppliedData", applicationSchema);

export default Application;
