import mongoose from "mongoose";

const experienceSchema = new mongoose.Schema(
  {
    nurse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Nurse",
      required: true,
      index: true,
    },
    email: { type: String, required: true, lowercase: true, trim: true },
    optionaldata: { type: String },
    certificate: { type: String },
  },
  { timestamps: true },
);

const ExperienceRequest = mongoose.model("Experience", experienceSchema);

export default ExperienceRequest;
