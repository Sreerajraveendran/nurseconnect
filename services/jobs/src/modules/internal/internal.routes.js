import { Router } from "express";
import { z } from "zod";
import { asyncHandler, objectId, requireInternalToken, validate } from "@nurseconnect/common";
import env from "../../config/env.js";
import * as jobsService from "../jobs/jobs.service.js";
import * as applicationsService from "../applications/applications.service.js";

/**
 * Service-to-service API of the jobs service, mounted at /internal. Not
 * routed by the public gateway, and every call must carry the shared
 * INTERNAL_API_TOKEN - without it these routes answer 404.
 *
 * Moved here from the monolith in Phase 4, with the same contracts, so the
 * callers (payments, shifts) only changed their JOBS_URL.
 */
const router = Router();

router.use(requireInternalToken(env.INTERNAL_API_TOKEN));

const ids = z.array(objectId).max(500).default([]);

/**
 * Batch job lookup (title, location, salary, date, owner) - payment history.
 *
 *   POST /internal/jobs/lookup { ids?: [id], ownerIds?: [id] } -> { jobs: [job] }
 */
router.post(
  "/jobs/lookup",
  validate({ body: z.object({ ids, ownerIds: ids }) }),
  asyncHandler(async (req, res) => {
    const jobs = await jobsService.findPublicJobs(req.body);
    res.status(200).json({ jobs });
  }),
);

/**
 * Applications with job, recruiter and nurse details - for the shifts
 * service (offers, confirmations and attendance hang off an application).
 * `ownerIds` finds applications to jobs those recruiters posted, which is
 * how shifts scopes a hospital's lists.
 *
 *   POST /internal/applications/lookup { ids?, nurseIds?, ownerIds? }
 *   -> { applications: [application] }
 */
router.post(
  "/applications/lookup",
  validate({ body: z.object({ ids, nurseIds: ids, ownerIds: ids }) }),
  asyncHandler(async (req, res) => {
    const applications = await applicationsService.findWithDetails(req.body);
    res.status(200).json({ applications });
  }),
);

export default router;
