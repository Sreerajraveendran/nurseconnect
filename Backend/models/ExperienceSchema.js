import mongoose from "mongoose";

const ExperienceSchema = new mongoose.Schema(
  {
    nurse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Nurse",
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    optionaldata: {
      type: String,
    },
    certificate: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

const certificateModel = mongoose.model("Experience", ExperienceSchema);

export default certificateModel;
