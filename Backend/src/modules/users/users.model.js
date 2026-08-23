import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { ROLES } from "../../middleware/authorize.js";

const SALT_ROUNDS = 10;

const userSchema = new mongoose.Schema(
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
    // `select: false` keeps the hash out of every query result by default.
    // Without it, `.populate("user")` on jobs hands the hash to any caller.
    password: { type: String, required: true, select: false },
    image: { type: String },
    number: { type: String },
    location: { type: String },
    block: { type: Boolean, default: false },
    verify: { type: Boolean, default: false },
    address: { type: String },
    role: {
      type: String,
      enum: [ROLES.USER, ROLES.HOSPITAL, ROLES.ADMIN],
      default: ROLES.USER,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      // Defence in depth: even if a query explicitly selects the hash, it is
      // stripped on the way out through res.json().
      transform: (_doc, ret) => {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  },
);

/**
 * Hashing lives on the model so there is exactly one place it can happen.
 * Guarded by isModified so re-saving a document never double-hashes.
 */
userSchema.pre("save", async function hashPassword(next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
  return next();
});

userSchema.methods.verifyPassword = function verifyPassword(candidate) {
  if (!this.password) {
    throw new Error("verifyPassword called on a document without its hash loaded");
  }
  return bcrypt.compare(candidate, this.password);
};

const User = mongoose.model("User", userSchema);

export default User;
