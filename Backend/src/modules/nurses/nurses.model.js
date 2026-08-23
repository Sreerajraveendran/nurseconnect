import mongoose from "mongoose";
import bcrypt from "bcrypt";

const SALT_ROUNDS = 10;

const nurseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: { type: String, required: true, select: false },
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

    // Moderation and payout state - only an admin may change these, which is
    // enforced at the route layer rather than trusted from the request body.
    verified: { type: Boolean, default: false },
    registered: { type: Boolean, default: false },
    blocked: { type: Boolean, default: false },
    agreement: { type: Boolean, default: false },
    stripeAccountId: { type: String },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  },
);

nurseSchema.pre("save", async function hashPassword(next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
  return next();
});

nurseSchema.methods.verifyPassword = function verifyPassword(candidate) {
  if (!this.password) {
    throw new Error("verifyPassword called on a document without its hash loaded");
  }
  return bcrypt.compare(candidate, this.password);
};

const Nurse = mongoose.model("Nurse", nurseSchema);

export default Nurse;
