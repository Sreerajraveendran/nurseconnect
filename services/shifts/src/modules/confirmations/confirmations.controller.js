import { asyncHandler } from "@nurseconnect/common";
import * as confirmationsService from "./confirmations.service.js";
import Confirmation from "./confirmations.model.js";
import { assertApplicationAccess, loadWithAccess, scopeFilter } from "../access.js";
import { announce } from "../events.js";

/**
 * Created by the hospital that posted the job (asking its applicant to
 * confirm) or by the applicant herself - never by anyone else.
 */
export const create = asyncHandler(async (req, res) => {
  const parties = await assertApplicationAccess(req.principal, req.body.notificationdata, ["owner", "nurse"]);
  const confirmation = await confirmationsService.create({ ...req.body, ...parties });
  await announce("confirmation", confirmation._id, parties);
  res.status(201).json(confirmation);
});

/** A nurse sees her confirmations, a hospital those on its jobs, an admin all. */
export const listAll = asyncHandler(async (req, res) => {
  const confirmations = await confirmationsService.listAll({ filter: scopeFilter(req.principal) });
  res.status(200).json({ success: true, succes: true, data: confirmations });
});

/** Only the two parties to the application (or an admin) may answer or hide it. */
export const update = asyncHandler(async (req, res) => {
  const { parties } = await loadWithAccess(Confirmation, req.params.id, req.principal, ["owner", "nurse"], "Confirmation");
  const confirmation = await confirmationsService.update(req.params.id, req.body);
  await announce("confirmation", confirmation._id, parties);
  // `date` was the original (misspelled) key; `data` is the corrected one.
  res.status(200).json({ success: true, data: confirmation, date: confirmation });
});
