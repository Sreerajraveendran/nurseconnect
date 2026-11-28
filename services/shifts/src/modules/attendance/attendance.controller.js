import { asyncHandler } from "@nurseconnect/common";
import * as attendanceService from "./attendance.service.js";
import Attendance from "./attendance.model.js";
import Notification from "../notifications/notifications.model.js";
import { loadWithAccess, scopeFilter } from "../access.js";
import { announce } from "../events.js";

/** Only the hospital that posted the job (or an admin) records attendance. */
export const create = asyncHandler(async (req, res) => {
  const { parties } = await loadWithAccess(Notification, req.body.attendanceData, req.principal, ["owner"], "Notification");
  const attendance = await attendanceService.create({ ...req.body, ...parties });
  await announce("attendance", attendance._id, parties);
  res.status(201).json(attendance);
});

/** A nurse sees her attendance, a hospital its shifts', an admin all. */
export const listAll = asyncHandler(async (req, res) => {
  const records = await attendanceService.listAll({ filter: scopeFilter(req.principal) });
  res.status(200).json({ success: true, data: records });
});

export const getById = asyncHandler(async (req, res) => {
  await loadWithAccess(Attendance, req.params.id, req.principal, ["owner", "nurse"], "Attendance");
  const attendance = await attendanceService.findById(req.params.id);
  res.status(200).json({ success: true, data: attendance });
});

export const setPaymentFlag = asyncHandler(async (req, res) => {
  const { parties } = await loadWithAccess(Attendance, req.params.id, req.principal, ["owner"], "Attendance");
  const attendance = await attendanceService.setPaymentFlag(req.params.id, req.body.payment);
  await announce("attendance", attendance._id, parties);
  res.status(200).json({ success: true, message: "payment updated", data: attendance });
});
