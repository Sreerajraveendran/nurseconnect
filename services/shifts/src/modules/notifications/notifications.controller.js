import { asyncHandler } from "@nurseconnect/common";
import * as notificationsService from "./notifications.service.js";
import Notification from "./notifications.model.js";
import { assertApplicationAccess, loadWithAccess, scopeFilter } from "../access.js";
import { announce } from "../events.js";

/** Only the hospital that posted the job (or an admin) sends the offer. */
export const create = asyncHandler(async (req, res) => {
  const parties = await assertApplicationAccess(req.principal, req.body.notificationdata, ["owner"]);
  const notification = await notificationsService.create({ ...req.body, ...parties });
  await announce("offer", notification._id, parties);
  res.status(201).json({ success: true, data: notification });
});

/** A nurse sees her offers, a hospital the offers on its jobs, an admin all. */
export const listAll = asyncHandler(async (req, res) => {
  const notifications = await notificationsService.listAll({ filter: scopeFilter(req.principal) });
  // Historic key "succes" retained alongside the corrected spelling so existing
  // clients keep working while callers migrate.
  res.status(200).json({ success: true, succes: true, data: notifications });
});

/** Shared shape of the three single-field updates below. */
function updater(field, allowed, message) {
  return asyncHandler(async (req, res) => {
    const { parties } = await loadWithAccess(Notification, req.params.id, req.principal, allowed, "Notification");
    const notification = await notificationsService.setField(req.params.id, field, req.body[field]);
    await announce("offer", notification._id, parties);
    res.status(200).json({ success: true, message, data: notification });
  });
}

export const setRead = updater("read", ["owner", "nurse"], "read updated");
export const setAttendance = updater("attendance", ["owner"], "attendance updated");
export const setReport = updater("report", ["owner"], "report updated");
