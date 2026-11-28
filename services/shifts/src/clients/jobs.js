import { createInternalClient } from "@nurseconnect/common";
import env from "../config/env.js";

/**
 * Applications, owned by the jobs service (JOBS_URL). Every
 * shift record hangs off an application: offers and confirmations store its
 * id in `notificationdata`, attendance reaches it through the offer.
 */
let client = createInternalClient({
  name: "jobs",
  baseUrl: env.JOBS_URL,
  token: env.INTERNAL_API_TOKEN,
});

export function setJobsClient(instance) {
  client = instance;
}

/** Nurse fields each response used to select in populate(). */
export const NURSE_FIELDS = {
  offer: ["name", "email", "phone", "image", "verified"],
  attendance: ["name", "email", "phone", "image", "verified", "stripeAccountId"],
};

/** Application fields, as the populated application document carried them. */
export const APPLICATION_FIELDS = "job nurse appliedAt disabled accepted __v";

function trimNurse(application, fields) {
  if (!application?.nurse) return application;
  const nurse = { _id: application.nurse._id };
  for (const field of fields) {
    if (application.nurse[field] !== undefined) nurse[field] = application.nurse[field];
  }
  return { ...application, nurse };
}

async function lookup(body) {
  const { applications = [] } = await client.post("/internal/applications/lookup", body);
  return applications;
}

/**
 * `attachRefs` loader: Map of application id -> application (with job,
 * recruiter and nurse), nurse trimmed to `nurseFields`.
 */
export function applicationsLoader(nurseFields) {
  return async (ids) => {
    const applications = await lookup({ ids });
    return new Map(applications.map((a) => [String(a._id), trimNurse(a, nurseFields)]));
  };
}

/** Demo seeding: a set of nurses' applications. */
export function applicationsOfNurses(nurseIds) {
  return lookup({ nurseIds });
}

/**
 * Raw application lookup for access checks: by ids, by nurse, or by the
 * recruiters who own the jobs (`ownerIds`).
 */
export function applicationsFor({ ids = [], nurseIds = [], ownerIds = [] }) {
  return lookup({ ids, nurseIds, ownerIds });
}
