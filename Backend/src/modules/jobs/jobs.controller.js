import asyncHandler from "../../utils/asyncHandler.js";
import { ROLES } from "../../middleware/authorize.js";
import * as jobsService from "./jobs.service.js";

export const listAll = asyncHandler(async (_req, res) => {
  const jobs = await jobsService.listAll();
  res.status(200).json({ success: true, data: jobs });
});

export const getById = asyncHandler(async (req, res) => {
  const job = await jobsService.findById(req.params.id);
  res.status(200).json({ success: true, data: job });
});

export const create = asyncHandler(async (req, res) => {
  const job = await jobsService.create(req.body, req.principal.id);
  res.status(201).json({ success: true, data: job });
});

export const setBlocked = asyncHandler(async (req, res) => {
  const job = await jobsService.setBlocked(req.params.id, req.body.blocked);
  res.status(200).json({ success: true, data: job });
});

/**
 * Hiding is available to the posting recruiter and to admins, so ownership is
 * checked here rather than with a blanket role gate.
 */
export const setHidden = asyncHandler(async (req, res) => {
  if (req.principal.role !== ROLES.ADMIN) {
    await jobsService.assertOwnedBy(req.params.id, req.principal.id);
  }

  const job = await jobsService.setHidden(req.params.id, req.body.hidden);
  res.status(200).json({
    success: true,
    message: "Job visibility updated",
    data: job,
  });
});
