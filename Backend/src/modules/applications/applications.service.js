import Application from "./applications.model.js";
import { ApiError } from "@nurseconnect/common";

const NURSE_FIELDS = "name email phone image about experience softskill verified";

export async function apply({ nurseId, jobId }) {
  const existing = await Application.findOne({ nurse: nurseId, job: jobId });
  if (existing) throw ApiError.conflict("You have already applied to this job");

  const application = await Application.create({ nurse: nurseId, job: jobId });
  await application.populate([{ path: "nurse", select: NURSE_FIELDS }, { path: "job" }]);
  return application;
}

export function listAll() {
  return Application.find({})
    .populate("nurse", NURSE_FIELDS)
    .populate("job")
    .sort({ appliedAt: -1 });
}

export function listByNurse(nurseId) {
  return Application.find({ nurse: nurseId })
    .populate("nurse", NURSE_FIELDS)
    .populate("job")
    .sort({ appliedAt: -1 });
}

/** Per-job application counts joined with job details, for the dashboard charts. */
export function countsByJob() {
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
