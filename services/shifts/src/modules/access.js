import { ApiError, ROLES } from "@nurseconnect/common";
import { applicationsFor } from "../clients/jobs.js";
import { partiesOf } from "./parties.js";
import Notification from "./notifications/notifications.model.js";

/**
 * Who may see or change a shift record: the two parties to its application -
 * the hospital that posted the job ("owner") and the nurse who applied - and
 * admins. Everyone else gets 403.
 */

/** Mongo filter for the records the caller may list. */
export function scopeFilter(principal) {
  if (principal.role === ROLES.ADMIN) return {};
  return principal.role === ROLES.NURSE ? { nurse: principal.id } : { owner: principal.id };
}

function assertAllowed(principal, parties, allowed) {
  if (principal.role === ROLES.ADMIN) return;
  if (allowed.includes("owner") && parties.owner === principal.id) return;
  if (allowed.includes("nurse") && parties.nurse === principal.id) return;
  throw ApiError.forbidden();
}

/** The parties to an application, from the jobs service (404 if it does not exist). */
export async function partiesOfApplication(applicationId) {
  const [application] = await applicationsFor({ ids: [String(applicationId)] });
  if (!application) throw ApiError.notFound("Application not found");
  return partiesOf(application);
}

/** Checks access to an application; returns its parties for the new record. */
export async function assertApplicationAccess(principal, applicationId, allowed) {
  const parties = await partiesOfApplication(applicationId);
  assertAllowed(principal, parties, allowed);
  return parties;
}

/**
 * Checks access to an existing record using its stored parties. Records
 * created before parties were stored fall back to their application (offers
 * and confirmations) or their offer (attendance).
 */
export async function assertRecordAccess(principal, record, allowed) {
  let parties = partiesOf(record);
  if (!parties.nurse || !parties.owner) {
    if (record.notificationdata) {
      parties = await partiesOfApplication(record.notificationdata);
    } else if (record.attendanceData) {
      const offer = await Notification.findById(record.attendanceData).lean();
      if (!offer) throw ApiError.notFound("Notification not found");
      parties = partiesOf(offer).nurse ? partiesOf(offer) : await partiesOfApplication(offer.notificationdata);
    }
  }
  assertAllowed(principal, parties, allowed);
  return parties;
}

/** Loads a record by id (404 if missing) and checks access to it. */
export async function loadWithAccess(Model, id, principal, allowed, label) {
  const record = await Model.findById(id).lean();
  if (!record) throw ApiError.notFound(`${label} not found`);
  const parties = await assertRecordAccess(principal, record, allowed);
  return { record, parties };
}
