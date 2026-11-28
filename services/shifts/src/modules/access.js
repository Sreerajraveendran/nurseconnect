import { ApiError, ROLES } from "@nurseconnect/common";
import { applicationsFor } from "../clients/jobs.js";
import Notification from "./notifications/notifications.model.js";
import Attendance from "./attendance/attendance.model.js";

/**
 * Who may see or change a shift record.
 *
 * Every offer, confirmation and attendance record hangs off a job
 * application. The job's poster ("owner": the hospital) and the applicant
 * ("nurse") are the only parties to it; an admin may act on anything. These
 * endpoints previously checked only that the caller was signed in, so any
 * account could read every nurse's attendance OTP or answer another nurse's
 * confirmation.
 */

/** Application ids whose shift records the caller may see; null means all (admin). */
export async function visibleApplicationIds(principal) {
  if (principal.role === ROLES.ADMIN) return null;
  const applications =
    principal.role === ROLES.NURSE
      ? await applicationsFor({ nurseIds: [principal.id] })
      : await applicationsFor({ ownerIds: [principal.id] });
  return applications.map((application) => String(application._id));
}

/**
 * Throws 403 unless the caller holds one of the `allowed` relations to the
 * application ("owner" posted the job, "nurse" applied), or is an admin.
 */
export async function assertApplicationAccess(principal, applicationId, allowed) {
  if (principal.role === ROLES.ADMIN) return;
  const [application] = await applicationsFor({ ids: [String(applicationId)] });
  if (!application) throw ApiError.notFound("Application not found");

  const ownerId = String(application.job?.user?._id ?? application.job?.user ?? "");
  const nurseId = String(application.nurse?._id ?? application.nurse ?? "");
  if (allowed.includes("owner") && ownerId === principal.id) return;
  if (allowed.includes("nurse") && nurseId === principal.id) return;
  throw ApiError.forbidden();
}

/** Same check, starting from a shift offer. */
export async function assertOfferAccess(principal, offerId, allowed) {
  const offer = await Notification.findById(offerId).select("notificationdata").lean();
  if (!offer) throw ApiError.notFound("Notification not found");
  await assertApplicationAccess(principal, offer.notificationdata, allowed);
}

/** Same check, starting from an attendance record (attendance -> offer -> application). */
export async function assertAttendanceAccess(principal, attendanceId, allowed) {
  const record = await Attendance.findById(attendanceId).select("attendanceData").lean();
  if (!record) throw ApiError.notFound("Attendance not found");
  if (principal.role === ROLES.ADMIN) return;
  await assertOfferAccess(principal, record.attendanceData, allowed);
}
