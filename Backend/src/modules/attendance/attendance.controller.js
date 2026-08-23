import asyncHandler from "../../utils/asyncHandler.js";
import * as attendanceService from "./attendance.service.js";

export const create = asyncHandler(async (req, res) => {
  const attendance = await attendanceService.create(req.body);
  res.status(201).json(attendance);
});

export const listAll = asyncHandler(async (_req, res) => {
  const records = await attendanceService.listAll();
  res.status(200).json({ success: true, data: records });
});

export const getById = asyncHandler(async (req, res) => {
  const attendance = await attendanceService.findById(req.params.id);
  res.status(200).json({ success: true, data: attendance });
});

export const setPaymentFlag = asyncHandler(async (req, res) => {
  const attendance = await attendanceService.setPaymentFlag(
    req.params.id,
    req.body.payment,
  );
  res
    .status(200)
    .json({ success: true, message: "payment updated", data: attendance });
});
