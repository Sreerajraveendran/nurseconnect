import mongoose from "mongoose";

/** `nurse` is an identity-service account id (see reviews.model.js). */
const experienceSchema = new mongoose.Schema(
  {
    nurse: {
      type: mongoose.Schema.Types.ObjectId,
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
