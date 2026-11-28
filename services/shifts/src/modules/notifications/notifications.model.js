import mongoose from "mongoose";
import { partyFields } from "../parties.js";

const notificationSchema = new mongoose.Schema(
  {
    ...partyFields,
    // The application this shift offer answers - owned by the jobs module, in
    // another database, so no `ref`: details come from the jobs client.
    notificationdata: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    description: { type: String, required: true },
    otp: { type: Number, required: true },
    date: { type: Date, required: true },
    accepted: { type: Boolean, default: false },
    read: { type: Boolean, default: null },
    attendance: { type: Boolean, default: false },
    report: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const Notification = mongoose.model("Notification", notificationSchema);

export default Notification;
