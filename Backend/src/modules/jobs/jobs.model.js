import mongoose from "mongoose";

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: { type: String, required: true, index: true },
    location: { type: String, required: true },
    coordinates: { type: [Number], required: true },
    level: { type: String, required: true },
    salary: { type: Number, required: true },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    date: { type: Date, required: true },
    startingTime: { type: String, required: true },
    endingTime: { type: String, required: true },
    preferences: { type: String },
    hidden: { type: Boolean, default: false },
    blocked: { type: Boolean, default: false },
    stop: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// The job board's default read: visible, unblocked postings, newest first.
jobSchema.index({ blocked: 1, hidden: 1, createdAt: -1 });

const Job = mongoose.model("addjob", jobSchema);

export default Job;
