import mongoose from "mongoose";
import { partyFields } from "../parties.js";

const confirmationSchema = new mongoose.Schema(
  {
    ...partyFields,
    // An application id (jobs module, another database) - see notifications.model.js.
    notificationdata: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    confirms: {
      type: String,
      enum: ["Pending", "Accepted", "Rejected"],
      default: "Pending",
    },
    hidden: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const Confirmation = mongoose.model("Confirmation", confirmationSchema);

export default Confirmation;
