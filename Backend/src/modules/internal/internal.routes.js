import { Router } from "express";
import { z } from "zod";
import { asyncHandler, objectId, requireInternalToken, validate } from "@nurseconnect/common";
import env from "../../config/env.js";
import * as usersService from "../users/users.service.js";
import * as nursesService from "../nurses/nurses.service.js";
import * as jobsService from "../jobs/jobs.service.js";
import * as applicationsService from "../applications/applications.service.js";

/**
 * Service-to-service API of the identity service, mounted at /internal.
 *
 * Not routed by the public gateway, and every call must carry the shared
 * INTERNAL_API_TOKEN - without it these routes answer 404.
 */
const router = Router();

router.use(requireInternalToken(env.INTERNAL_API_TOKEN));

const ids = z.array(objectId).max(500).default([]);

/**
 * Batch account lookup. Other services call this to show who wrote a review,
 * filed a complaint, etc., instead of joining against this service's data.
 *
 *   POST /internal/accounts/lookup
 *   { userIds?: [id], nurseIds?: [id], emails?: [email] }
 *   -> { users: [profile], nurses: [profile] }
 *
 * `emails` matches either kind of account (used by seeders).
 */
router.post(
  "/accounts/lookup",
  validate({
    body: z.object({
      userIds: ids,
      nurseIds: ids,
      emails: z.array(z.string().trim().toLowerCase().email()).max(100).default([]),
    }),
  }),
  asyncHandler(async (req, res) => {
    const { userIds, nurseIds, emails } = req.body;
    const [users, nurses] = await Promise.all([
      usersService.findPublicProfiles({ ids: userIds, emails }),
      nursesService.findPublicProfiles({ ids: nurseIds, emails }),
    ]);
    res.status(200).json({ users, nurses });
  }),
);

/**
 * A nurse's Stripe Connect payout profile, for the payments service.
 *
 * The connected account id stays on the nurse record because the frontend
 * reads it from the nurse's own profile (/nurse/me) to decide whether to show
 * the payout onboarding prompt; payments reads and writes it through here.
 */
router.get(
  "/nurses/:id/payout-profile",
  validate({ params: z.object({ id: objectId }) }),
  asyncHandler(async (req, res) => {
    const profile = await nursesService.findPayoutProfile(req.params.id);
    if (!profile) return res.status(404).json({ success: false, message: "Nurse not found" });
    return res.status(200).json(profile);
  }),
);

router.put(
  "/nurses/:id/stripe-account",
  validate({
    params: z.object({ id: objectId }),
    body: z.object({ stripeAccountId: z.string().trim().min(1) }),
  }),
  asyncHandler(async (req, res) => {
    await nursesService.attachStripeAccount(req.params.id, req.body.stripeAccountId);
    res.status(200).json({ success: true });
  }),
);

/**
 * Batch job lookup (title, location, salary, date, owner). Belongs to the jobs
 * module and moves with it when jobs becomes its own service.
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
 * Applications with job, recruiter and nurse details, for the shifts service
 * (shift offers, confirmations and attendance hang off an application).
 * Belongs to the jobs module and moves with it in Phase 4.
 *
 *   POST /internal/applications/lookup { ids?: [id], nurseIds?: [id] }
 *   -> { applications: [application] }
 */
router.post(
  "/applications/lookup",
  validate({ body: z.object({ ids, nurseIds: ids }) }),
  asyncHandler(async (req, res) => {
    const applications = await applicationsService.findWithDetails(req.body);
    res.status(200).json({ applications });
  }),
);

export default router;
