import asyncHandler from "../../utils/asyncHandler.js";
import * as confirmationsService from "./confirmations.service.js";

export const create = asyncHandler(async (req, res) => {
  const confirmation = await confirmationsService.create(req.body);
  res.status(201).json(confirmation);
});

export const listAll = asyncHandler(async (_req, res) => {
  const confirmations = await confirmationsService.listAll();
  res.status(200).json({ success: true, succes: true, data: confirmations });
});

export const update = asyncHandler(async (req, res) => {
  const confirmation = await confirmationsService.update(req.params.id, req.body);
  // `date` was the original (misspelled) key; `data` is the corrected one.
  res.status(200).json({ success: true, data: confirmation, date: confirmation });
});
