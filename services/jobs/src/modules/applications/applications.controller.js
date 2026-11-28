import { asyncHandler, ApiError, publishEvent, ROLES } from "@nurseconnect/common";
import * as applicationsService from "./applications.service.js";

/**
 * A nurse applies as themselves. The old endpoint took `nurseId` from the body,
 * which let any caller apply on another nurse's behalf.
 */
/**
 * Tells the realtime service an application changed, so the nurse's and the
 * hospital's screens refresh at once. Ids only; each screen re-fetches.
 */
function announce(applicationId, nurse, owner) {
  return publishEvent("jobs.application", {
    id: String(applicationId),
    nurse: nurse ? String(nurse) : null,
    owner: owner ? String(owner) : null,
  });
}

export const apply = asyncHandler(async (req, res) => {
  const application = await applicationsService.apply({
    nurseId: req.principal.id,
    jobId: req.body.jobId,
  });
  await announce(application._id, req.principal.id, application.job?.user);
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
/** Only the job's poster (or an admin) moderates; returns the owner's id. */
async function assertMayModerate(req) {
  const ownerId = await applicationsService.findJobOwner(req.params.id);
  if (req.principal.role !== ROLES.ADMIN && ownerId !== req.principal.id) throw ApiError.forbidden();
  return ownerId;
}

export const setAccepted = asyncHandler(async (req, res) => {
  const ownerId = await assertMayModerate(req);
  const application = await applicationsService.setAccepted(
    req.params.id,
    req.body.accepted,
  );
  await announce(application._id, application.nurse, ownerId);
  res.status(200).json({ success: true, data: application });
});

export const setDisabled = asyncHandler(async (req, res) => {
  const ownerId = await assertMayModerate(req);
  const application = await applicationsService.setDisabled(
    req.params.id,
    req.body.disabled,
  );
  await announce(application._id, application.nurse, ownerId);
  res.status(200).json({ success: true, data: application });
});
