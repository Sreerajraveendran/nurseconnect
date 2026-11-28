import Notification from "./notifications.model.js";
import { ApiError, attachRefs } from "@nurseconnect/common";
import { APPLICATION_FIELDS, NURSE_FIELDS, applicationsLoader } from "../../clients/jobs.js";

/**
 * Notifications hang off an application, which in turn references the job and
 * the nurse. The application (with its job, recruiter and nurse) comes from
 * the jobs module in the shape the monolith's nested populate() produced.
 */
export const APPLICATION_REF = {
  path: "notificationdata",
  select: APPLICATION_FIELDS,
  load: applicationsLoader(NURSE_FIELDS.offer),
};

export function create(data) {
  return Notification.create(data);
}

/** `applicationIds`: only offers on these applications; null/undefined = all. */
export async function listAll({ applicationIds } = {}) {
  const filter = applicationIds ? { notificationdata: { $in: applicationIds } } : {};
  const notifications = await Notification.find(filter).sort({ createdAt: -1 });
  return attachRefs(notifications, [APPLICATION_REF]);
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

