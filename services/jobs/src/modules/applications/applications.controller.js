import { asyncHandler, ApiError, ROLES } from "@nurseconnect/common";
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

/**
 * Each caller sees only applications that concern them: a nurse her own, a
 * recruiter or hospital those to the jobs they posted, an admin all. (Every
 * page already filtered to these client-side; the server now enforces it.)
 */
export const listAll = asyncHandler(async (req, res) => {
  const { role, id } = req.principal;
  const applications =
    role === ROLES.ADMIN
      ? await applicationsService.listAll()
      : role === ROLES.NURSE
        ? await applicationsService.listByNurse(id)
        : await applicationsService.listForOwner(id);

  res.status(200).json({ success: true, data: applications });
});

/** Per-job counts: a hospital's own jobs, or every job for an admin. */
export const counts = asyncHandler(async (req, res) => {
  const { role, id } = req.principal;
  const data = await applicationsService.countsByJob(role === ROLES.ADMIN ? {} : { ownerId: id });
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
