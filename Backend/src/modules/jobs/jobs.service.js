import Job from "./jobs.model.js";
import ApiError from "../../utils/ApiError.js";
import sanitizeRichText from "../../utils/sanitizeHtml.js";

/**
 * Recruiter details are joined for the job cards, but only the fields the UI
 * actually renders. Selecting explicitly means adding a sensitive column to the
 * User schema later cannot silently widen this public payload.
 */
const RECRUITER_FIELDS = "name email image location address number role";

export function listAll() {
  return Job.find({}).populate("user", RECRUITER_FIELDS).sort({ createdAt: -1 });
}

export async function findById(id) {
  const job = await Job.findById(id).populate("user", RECRUITER_FIELDS);
  if (!job) throw ApiError.notFound("Job not found");
  return job;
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
