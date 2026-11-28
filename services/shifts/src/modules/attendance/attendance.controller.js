import { asyncHandler } from "@nurseconnect/common";
import * as attendanceService from "./attendance.service.js";
import { assertAttendanceAccess, assertOfferAccess, visibleApplicationIds } from "../access.js";

/** Only the hospital that posted the job (or an admin) records attendance. */
export const create = asyncHandler(async (req, res) => {
  await assertOfferAccess(req.principal, req.body.attendanceData, ["owner"]);
  const attendance = await attendanceService.create(req.body);
  res.status(201).json(attendance);
});

/** A nurse sees her attendance, a hospital its shifts', an admin all. */
export const listAll = asyncHandler(async (req, res) => {
  const applicationIds = await visibleApplicationIds(req.principal);
  const records = await attendanceService.listAll({ applicationIds });
  res.status(200).json({ success: true, data: records });
});

export const getById = asyncHandler(async (req, res) => {
  await assertAttendanceAccess(req.principal, req.params.id, ["owner", "nurse"]);
  const attendance = await attendanceService.findById(req.params.id);
  res.status(200).json({ success: true, data: attendance });
});

export const setPaymentFlag = asyncHandler(async (req, res) => {
  await assertAttendanceAccess(req.principal, req.params.id, ["owner"]);
  const attendance = await attendanceService.setPaymentFlag(
    req.params.id,
    req.body.payment,
  );
  res
    .status(200)
    .json({ success: true, message: "payment updated", data: attendance });
});
