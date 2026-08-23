import mongoose from "mongoose";
const userSchema = mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    image: { type: String },
    number: { type: String },
    location: { type: String },
    block: { type: Boolean, default: false },
    verify: { type: Boolean, default: false },
    address: { type: String },
    role: {
      type: String,
      enum: ["user", "hospital"],
    },
  },
  {
    timestamps: true,
  }
);
const userModel = mongoose.model("User", userSchema);

export default userModel;
