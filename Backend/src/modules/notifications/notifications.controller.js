import asyncHandler from "../../utils/asyncHandler.js";
import * as notificationsService from "./notifications.service.js";

export const create = asyncHandler(async (req, res) => {
  const notification = await notificationsService.create(req.body);
  res.status(201).json({ success: true, data: notification });
});

export const listAll = asyncHandler(async (_req, res) => {
  const notifications = await notificationsService.listAll();
  // Historic key "succes" retained alongside the corrected spelling so existing
  // clients keep working while callers migrate.
  res.status(200).json({ success: true, succes: true, data: notifications });
});

export const setRead = asyncHandler(async (req, res) => {
  const notification = await notificationsService.setRead(req.params.id, req.body.read);
  res.status(200).json({ success: true, message: "read updated", data: notification });
});

export const setAttendance = asyncHandler(async (req, res) => {
  const notification = await notificationsService.setAttendance(
    req.params.id,
    req.body.attendance,
  );
  res
    .status(200)
    .json({ success: true, message: "attendance updated", data: notification });
});

export const setReport = asyncHandler(async (req, res) => {
  const notification = await notificationsService.setReport(
    req.params.id,
    req.body.report,
  );
  res.status(200).json({ success: true, message: "report updated", data: notification });
});
