import mongoose from "mongoose";
const notificationSchema = new mongoose.Schema(
  {
    notificationdata: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AppliedData",
      required: true,
    },
    description: {
      type: String,
      required: true,
    },

    otp: {
      type: Number,
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    accepted: {
      type: Boolean,
      default: false,
    },
    read: {
      type: Boolean,
      default: null,
    },
    attendance: {
      type: Boolean,
      default: false,
    },
    report: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);
const NotificationModel = mongoose.model("Notification", notificationSchema);
export default NotificationModel;
