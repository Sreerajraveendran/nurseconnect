import mongoose from "mongoose";
import { partyFields } from "../parties.js";

const attendanceSchema = new mongoose.Schema(
  {
    ...partyFields,
    attendanceData: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Notification",
      required: true,
      index: true,
    },
    attendance: { type: Boolean, default: false },
    payment: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const Attendance = mongoose.model("attendance", attendanceSchema);

export default Attendance;
