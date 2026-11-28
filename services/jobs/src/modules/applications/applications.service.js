import Application from "./applications.model.js";
// Registers the Job model that applications populate locally.
import Job from "../jobs/jobs.model.js";
import mongoose from "mongoose";
import { ApiError, attachRefs } from "@nurseconnect/common";
import { nursesById, usersById } from "../../clients/identity.js";

const NURSE_FIELDS = "name email phone image about experience softskill verified";

/** The applicant, from the identity service, in place of populate("nurse"). */
const APPLICANT = { path: "nurse", select: NURSE_FIELDS, load: nursesById };

export async function apply({ nurseId, jobId }) {
  const existing = await Application.findOne({ nurse: nurseId, job: jobId });
  if (existing) throw ApiError.conflict("You have already applied to this job");

  const application = await Application.create({ nurse: nurseId, job: jobId });
  // The job is in this service's database; the nurse is not.
  await application.populate("job");
  const [withNurse] = await attachRefs([application], [APPLICANT]);
  return withNurse;
}

export async function listAll() {
  const applications = await Application.find({}).populate("job").sort({ appliedAt: -1 });
  return attachRefs(applications, [APPLICANT]);
}

/** Ids of the jobs a recruiter posted. */
async function jobIdsOwnedBy(ownerId) {
  const jobs = await Job.find({ user: ownerId }).select("_id").lean();
  return jobs.map((job) => job._id);
}

/** Applications to a recruiter's own jobs - what a hospital may see. */
export async function listForOwner(ownerId) {
  const applications = await Application.find({ job: { $in: await jobIdsOwnedBy(ownerId) } })
    .populate("job")
    .sort({ appliedAt: -1 });
  return attachRefs(applications, [APPLICANT]);
}

export async function listByNurse(nurseId) {
  const applications = await Application.find({ nurse: nurseId }).populate("job").sort({ appliedAt: -1 });
  return attachRefs(applications, [APPLICANT]);
}

/** Per-job application counts joined with job details, for the dashboard charts. */
export function countsByJob({ ownerId } = {}) {
  // A recruiter sees counts for their own jobs only; an admin (no ownerId) all.
  const ownerOnly = ownerId
    ? [{ $match: { "jobDetails.user": new mongoose.Types.ObjectId(String(ownerId)) } }]
    : [];
  return Application.aggregate([
    { $group: { _id: "$job", count: { $sum: 1 } } },
    {
      $lookup: {
        from: "addjobs",
        localField: "_id",
        foreignField: "_id",
        as: "jobDetails",
      },
    },
    { $unwind: "$jobDetails" },
    ...ownerOnly,
    {
      $project: {
        _id: 0,
        jobId: "$_id",
        jobTitle: "$jobDetails.title",
        location: "$jobDetails.location",
        count: 1,
        user: "$jobDetails.user",
        jobdate: "$jobDetails.date",
        date: {
          $dateToString: { format: "%d-%m-%Y", date: "$jobDetails.updatedAt" },
        },
      },
    },
  ]);
}

async function setField(id, field, value) {
  const application = await Application.findByIdAndUpdate(
    id,
    { [field]: value },
    { new: true },
  );
  if (!application) throw ApiError.notFound("Application not found");
  return application;
}

export const setAccepted = (id, accepted) => setField(id, "accepted", accepted);
export const setDisabled = (id, disabled) => setField(id, "disabled", disabled);

/**
 * Resolves the recruiter who owns the job an application targets, so a
 * hospital can only act on applications to its own postings.
 */
export async function findJobOwner(applicationId) {
  const application = await Application.findById(applicationId).populate({
    path: "job",
    select: "user",
  });
  if (!application) throw ApiError.notFound("Application not found");
  return application.job?.user ? String(application.job.user) : null;
}

/**
 * Applications with their job (and the job's recruiter) and nurse, for the
 * shifts service (via /internal). This is the nested shape shift offers,
 * confirmations and attendance used to build with populate(); the nurse
 * fields are the union of what those three need, and each trims its own.
 */
const SHIFT_JOB_RECRUITER_FIELDS = "name email image location";
const SHIFT_NURSE_FIELDS = "name email phone image verified stripeAccountId";

export async function findWithDetails({ ids = [], nurseIds = [], ownerIds = [] }) {
  const or = [];
  if (ids.length) or.push({ _id: { $in: ids } });
  if (nurseIds.length) or.push({ nurse: { $in: nurseIds } });
  // ownerIds: applications to jobs these recruiters posted (shifts scoping).
  if (ownerIds.length) {
    const jobs = await Job.find({ user: { $in: ownerIds } }).select("_id").lean();
    or.push({ job: { $in: jobs.map((job) => job._id) } });
  }
  if (!or.length) return [];

  const applications = await Application.find({ $or: or }).populate("job").lean();
  // attachRefs fills the plain objects in place: recruiter inside each job,
  // then the nurse on each application.
  await attachRefs(
    applications.map((application) => application.job).filter(Boolean),
    [{ path: "user", select: SHIFT_JOB_RECRUITER_FIELDS, load: usersById }],
  );
  return attachRefs(applications, [
    { path: "nurse", select: SHIFT_NURSE_FIELDS, load: nursesById },
  ]);
}
