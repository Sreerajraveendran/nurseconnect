import Attendance from "./attendance.model.js";
import { ApiError } from "@nurseconnect/common";

/**
 * Attendance -> Notification -> Application -> (Job -> Recruiter, Nurse).
 * Four levels deep, which is why this shape is defined once and reused.
 */
const DEEP_POPULATE = {
  path: "attendanceData",
  populate: {
    path: "notificationdata",
    populate: [
      { path: "job", populate: { path: "user", select: "name email image location" } },
      { path: "nurse", select: "name email phone image verified stripeAccountId" },
    ],
  },
};

export function create(data) {
  return Attendance.create(data);
}

export function listAll() {
  return Attendance.find({}).populate(DEEP_POPULATE).sort({ createdAt: -1 });
}

export async function findById(id) {
  const attendance = await Attendance.findById(id).populate(DEEP_POPULATE);
  if (!attendance) throw ApiError.notFound("Attendance not found");
  return attendance;
}

export async function setPaymentFlag(id, payment) {
  const attendance = await Attendance.findByIdAndUpdate(id, { payment }, { new: true });
  if (!attendance) throw ApiError.notFound("Attendance not found");
  return attendance;
}
