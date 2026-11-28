import { Router } from "express";
import { z } from "zod";
import { asyncHandler, objectId, requireInternalToken, validate } from "@nurseconnect/common";
import env from "../../config/env.js";
import * as usersService from "../users/users.service.js";
import * as nursesService from "../nurses/nurses.service.js";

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

export default router;
