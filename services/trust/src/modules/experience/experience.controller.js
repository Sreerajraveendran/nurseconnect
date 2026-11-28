import { ApiError, asyncHandler, ROLES } from "@nurseconnect/common";
import * as experienceService from "./experience.service.js";
import { findNurse } from "../../clients/identity.js";

/** The caller's own email, from the identity service (no local account copy). */
async function callerEmail(nurseId) {
  const nurse = await findNurse(nurseId);
  if (!nurse) throw ApiError.unauthorized("Account no longer exists");
  return nurse.email;
}

export const create = asyncHandler(async (req, res) => {
  // The requesting nurse is the authenticated caller.
  const request = await experienceService.create({
    nurse: req.principal.id,
    email: req.body.email ?? (await callerEmail(req.principal.id)),
    optionaldata: req.body.optionaldata,
  });
  res.status(201).json({ success: true, data: request });
});

/** A nurse sees only her own requests (and certificates); an admin sees all. */
export const listAll = asyncHandler(async (req, res) => {
  const { role, id } = req.principal;
  const requests = await experienceService.listAll(role === ROLES.NURSE ? { nurse: id } : {});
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
