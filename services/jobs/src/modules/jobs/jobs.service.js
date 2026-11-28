import Job from "./jobs.model.js";
import { ApiError, attachRefs, sanitizeRichText } from "@nurseconnect/common";
import { usersById } from "../../clients/identity.js";

/**
 * Recruiter details are joined for the job cards, but only the fields the UI
 * actually renders. Selecting explicitly means adding a sensitive column to the
 * User schema later cannot silently widen this public payload.
 */
const RECRUITER_FIELDS = "name email image location address number role";

/** The recruiter, from the identity service, in place of populate("user"). */
const RECRUITER = { path: "user", select: RECRUITER_FIELDS, load: usersById };

export async function listAll() {
  const jobs = await Job.find({}).sort({ createdAt: -1 });
  return attachRefs(jobs, [RECRUITER]);
}

export async function findById(id) {
  const job = await Job.findById(id);
  if (!job) throw ApiError.notFound("Job not found");
  const [withRecruiter] = await attachRefs([job], [RECRUITER]);
  return withRecruiter;
}

/** `ownerId` comes from the authenticated principal, never the request body. */
export async function create(data, ownerId) {
  const job = await Job.create({
    ...data,
    // Rich text from the editor is sanitised before it is ever stored.
    description: sanitizeRichText(data.description),
    user: ownerId,
  });
  return job;
}

async function setFlag(id, flag, value) {
  const job = await Job.findByIdAndUpdate(id, { [flag]: value }, { new: true });
  if (!job) throw ApiError.notFound("Job not found");
  return job;
}

export const setBlocked = (id, blocked) => setFlag(id, "blocked", blocked);
export const setHidden = (id, hidden) => setFlag(id, "hidden", hidden);

/** Confirms the caller owns the job before an ownership-scoped mutation. */
export async function assertOwnedBy(id, ownerId) {
  const job = await Job.findById(id).select("user");
  if (!job) throw ApiError.notFound("Job not found");
  if (String(job.user) !== String(ownerId)) throw ApiError.forbidden();
  return job;
}

/** Fields other services may read about a job posting (payment history, ...). */
export const PUBLIC_JOB_FIELDS = "title location salary date user";

/**
 * Batch read for other services (via /internal). `ownerIds` finds a
 * recruiter's postings (used by seeders).
 */
export function findPublicJobs({ ids = [], ownerIds = [] }) {
  const or = [];
  if (ids.length) or.push({ _id: { $in: ids } });
  if (ownerIds.length) or.push({ user: { $in: ownerIds } });
  if (!or.length) return [];
  return Job.find({ $or: or }).select(PUBLIC_JOB_FIELDS).lean();
}
