import { asyncHandler } from "@nurseconnect/common";
import { ApiError } from "@nurseconnect/common";
import * as confirmationsService from "./confirmations.service.js";
import Confirmation from "./confirmations.model.js";
import { assertApplicationAccess, visibleApplicationIds } from "../access.js";

/**
 * Created by the hospital that posted the job (asking its applicant to
 * confirm) or by the applicant herself - never by anyone else.
 */
export const create = asyncHandler(async (req, res) => {
  await assertApplicationAccess(req.principal, req.body.notificationdata, ["owner", "nurse"]);
  const confirmation = await confirmationsService.create(req.body);
  res.status(201).json(confirmation);
});

/** A nurse sees her confirmations, a hospital those on its jobs, an admin all. */
export const listAll = asyncHandler(async (req, res) => {
  const applicationIds = await visibleApplicationIds(req.principal);
  const confirmations = await confirmationsService.listAll({ applicationIds });
  res.status(200).json({ success: true, succes: true, data: confirmations });
});

/** Only the two parties to the application (or an admin) may answer or hide it. */
export const update = asyncHandler(async (req, res) => {
  const existing = await Confirmation.findById(req.params.id).select("notificationdata").lean();
  if (!existing) throw ApiError.notFound("Confirmation not found");
  await assertApplicationAccess(req.principal, existing.notificationdata, ["owner", "nurse"]);
  const confirmation = await confirmationsService.update(req.params.id, req.body);
  // `date` was the original (misspelled) key; `data` is the corrected one.
  res.status(200).json({ success: true, data: confirmation, date: confirmation });
});
