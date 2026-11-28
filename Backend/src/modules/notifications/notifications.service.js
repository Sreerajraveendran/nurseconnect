import Notification from "./notifications.model.js";
import { ApiError } from "@nurseconnect/common";

/**
 * Notifications hang off an application, which in turn references the job and
 * the nurse. This is the shared nested-populate shape the UI expects.
 */
const DEEP_POPULATE = {
  path: "notificationdata",
  populate: [
    { path: "job", populate: [{ path: "user", select: "name email image location" }] },
    { path: "nurse", select: "name email phone image verified" },
  ],
};

export function create(data) {
  return Notification.create(data);
}

export function listAll() {
  return Notification.find({}).populate(DEEP_POPULATE).sort({ createdAt: -1 });
}

async function setField(id, field, value) {
  const notification = await Notification.findByIdAndUpdate(
    id,
    { [field]: value },
    { new: true },
  );
  if (!notification) throw ApiError.notFound("Notification not found");
  return notification;
}

export const setRead = (id, read) => setField(id, "read", read);
export const setAttendance = (id, attendance) => setField(id, "attendance", attendance);
export const setReport = (id, report) => setField(id, "report", report);

export { DEEP_POPULATE };
