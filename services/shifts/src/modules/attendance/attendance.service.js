import Attendance from "./attendance.model.js";
// The offers attendance hangs off (populated locally, and used for scoping).
import Notification from "../notifications/notifications.model.js";
import { ApiError, attachRefs } from "@nurseconnect/common";
import { APPLICATION_FIELDS, NURSE_FIELDS, applicationsLoader } from "../../clients/jobs.js";

/**
 * Attendance -> Notification -> Application -> (Job -> Recruiter, Nurse).
 * The first hop is local (both live in this service), so it stays a
 * populate(); the application comes from the jobs module, with the nurse's
 * Stripe account id included as it was before.
 */
const APPLICATION_REF = {
  path: "notificationdata",
  select: APPLICATION_FIELDS,
  load: applicationsLoader(NURSE_FIELDS.attendance),
};

async function withDetails(records) {
  const plain = records.map((record) => record.toJSON());
  // attachRefs fills the nested offers in place.
  await attachRefs(plain.map((record) => record.attendanceData).filter(Boolean), [APPLICATION_REF]);
  return plain;
}

export function create(data) {
  return Attendance.create(data);
}

/** `applicationIds`: only attendance for offers on these applications; null = all. */
export async function listAll({ applicationIds } = {}) {
  let filter = {};
  if (applicationIds) {
    const offers = await Notification.find({ notificationdata: { $in: applicationIds } }).select("_id").lean();
    filter = { attendanceData: { $in: offers.map((offer) => offer._id) } };
  }
  const records = await Attendance.find(filter).populate("attendanceData").sort({ createdAt: -1 });
  return withDetails(records);
}

export async function findById(id) {
  const attendance = await Attendance.findById(id).populate("attendanceData");
  if (!attendance) throw ApiError.notFound("Attendance not found");
  const [detailed] = await withDetails([attendance]);
  return detailed;
}

export async function setPaymentFlag(id, payment) {
  const attendance = await Attendance.findByIdAndUpdate(id, { payment }, { new: true });
  if (!attendance) throw ApiError.notFound("Attendance not found");
  return attendance;
}
