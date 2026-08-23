import asyncHandler from "../../utils/asyncHandler.js";
import * as experienceService from "./experience.service.js";

export const create = asyncHandler(async (req, res) => {
  // The requesting nurse is the authenticated caller.
  const request = await experienceService.create({
    nurse: req.principal.id,
    email: req.body.email ?? req.principal.account.email,
    optionaldata: req.body.optionaldata,
  });
  res.status(201).json({ success: true, data: request });
});

export const listAll = asyncHandler(async (_req, res) => {
  const requests = await experienceService.listAll();
  res.status(200).json(requests);
});

export const update = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  // Stored as a bare filename, matching how the frontend builds the URL.
  if (req.file) updates.certificate = req.file.filename;

  const request = await experienceService.update(req.params.id, updates);
  res.status(200).json({
    success: true,
    message: "Certificate updated successfully",
    data: request,
  });
});
