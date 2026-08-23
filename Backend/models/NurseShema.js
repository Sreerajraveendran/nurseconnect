import mongoose from "mongoose";

const nurseSchema = mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { type: String, required: true },
    image: { type: String },
    address: { type: String },
    SSLCmark: { type: String },
    SSLCschool: { type: String },
    SSLCcertificate: { type: String },
    HSmark: { type: String },
    HSschool: { type: String },
    HScertificate: { type: String },
    Nursingmark: { type: String },
    Nursingcollege: { type: String },
    Nursingcertificate: { type: String },
    about: { type: String },
    experience: { type: String, required: true, default: "fresher" },
    experienceCertificate: { type: String },
    softskill: { type: [String], default: [] },
    verified: { type: Boolean, default: false },
    registered: { type: Boolean, default: false },
    blocked: { type: Boolean, default: false },
    stripeAccountId: { type: String },
    agreement: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);
const nurseModel = mongoose.model("Nurse", nurseSchema);
export default nurseModel;
