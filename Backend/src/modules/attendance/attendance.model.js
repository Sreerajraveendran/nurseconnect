import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema(
  {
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
