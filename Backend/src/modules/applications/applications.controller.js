import asyncHandler from "../../utils/asyncHandler.js";
import ApiError from "../../utils/ApiError.js";
import { ROLES } from "../../middleware/authorize.js";
import * as applicationsService from "./applications.service.js";

/**
 * A nurse applies as themselves. The old endpoint took `nurseId` from the body,
 * which let any caller apply on another nurse's behalf.
 */
export const apply = asyncHandler(async (req, res) => {
  const application = await applicationsService.apply({
    nurseId: req.principal.id,
    jobId: req.body.jobId,
  });
  res.status(201).json(application);
});

export const listAll = asyncHandler(async (req, res) => {
  // Nurses see only their own applications; staff see the full list.
  const applications =
    req.principal.role === ROLES.NURSE
      ? await applicationsService.listByNurse(req.principal.id)
      : await applicationsService.listAll();

  res.status(200).json({ success: true, data: applications });
});

export const counts = asyncHandler(async (_req, res) => {
  const data = await applicationsService.countsByJob();
  res.status(200).json(data);
});

/** Shared ownership gate for the two status mutations below. */
async function assertMayModerate(req) {
  if (req.principal.role === ROLES.ADMIN) return;

  const ownerId = await applicationsService.findJobOwner(req.params.id);
  if (ownerId !== req.principal.id) throw ApiError.forbidden();
}

export const setAccepted = asyncHandler(async (req, res) => {
  await assertMayModerate(req);
  const application = await applicationsService.setAccepted(
    req.params.id,
    req.body.accepted,
  );
  res.status(200).json({ success: true, data: application });
});

export const setDisabled = asyncHandler(async (req, res) => {
  await assertMayModerate(req);
  const application = await applicationsService.setDisabled(
    req.params.id,
    req.body.disabled,
  );
  res.status(200).json({ success: true, data: application });
});
