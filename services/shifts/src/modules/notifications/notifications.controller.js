import { asyncHandler } from "@nurseconnect/common";
import * as notificationsService from "./notifications.service.js";
import { assertApplicationAccess, assertOfferAccess, visibleApplicationIds } from "../access.js";

/** Only the hospital that posted the job (or an admin) sends the offer. */
export const create = asyncHandler(async (req, res) => {
  await assertApplicationAccess(req.principal, req.body.notificationdata, ["owner"]);
  const notification = await notificationsService.create(req.body);
  res.status(201).json({ success: true, data: notification });
});

/** A nurse sees her offers, a hospital the offers on its jobs, an admin all. */
export const listAll = asyncHandler(async (req, res) => {
  const applicationIds = await visibleApplicationIds(req.principal);
  const notifications = await notificationsService.listAll({ applicationIds });
  // Historic key "succes" retained alongside the corrected spelling so existing
  // clients keep working while callers migrate.
  res.status(200).json({ success: true, succes: true, data: notifications });
});

export const setRead = asyncHandler(async (req, res) => {
  await assertOfferAccess(req.principal, req.params.id, ["owner", "nurse"]);
  const notification = await notificationsService.setRead(req.params.id, req.body.read);
  res.status(200).json({ success: true, message: "read updated", data: notification });
});

export const setAttendance = asyncHandler(async (req, res) => {
  await assertOfferAccess(req.principal, req.params.id, ["owner"]);
  const notification = await notificationsService.setAttendance(
    req.params.id,
    req.body.attendance,
  );
  res
    .status(200)
    .json({ success: true, message: "attendance updated", data: notification });
});

export const setReport = asyncHandler(async (req, res) => {
  await assertOfferAccess(req.principal, req.params.id, ["owner"]);
  const notification = await notificationsService.setReport(
    req.params.id,
    req.body.report,
  );
  res.status(200).json({ success: true, message: "report updated", data: notification });
});
