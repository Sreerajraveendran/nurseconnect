import { createInternalClient } from "@nurseconnect/common";
import env from "../config/env.js";

/**
 * Job postings, owned by the jobs module (today inside the monolith; JOBS_URL
 * moves to the jobs service when it is extracted). Payment records store
 * only the job id; history shows title, location, salary and date.
 */
let client = createInternalClient({
  name: "jobs",
  baseUrl: env.JOBS_URL,
  token: env.INTERNAL_API_TOKEN,
});

export function setJobsClient(instance) {
  client = instance;
}

/** Map of id -> job, for attachRefs. */
export async function jobsById(ids) {
  const { jobs = [] } = await client.post("/internal/jobs/lookup", { ids });
  return new Map(jobs.map((j) => [String(j._id), j]));
}

/** Demo seeding: a recruiter's postings. */
export async function jobsByOwners(ownerIds) {
  const { jobs = [] } = await client.post("/internal/jobs/lookup", { ownerIds });
  return jobs;
}
