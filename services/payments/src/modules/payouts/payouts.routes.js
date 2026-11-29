import { Router } from "express";
import { z } from "zod";
import authenticate from "../../middleware/authenticate.js";
import { authorize, ROLES, validate, objectId, ApiError } from "@nurseconnect/common";
import * as controller from "./payouts.controller.js";

const router = Router();

const nurseIdParam = z.object({ nurseId: objectId });

/**
 * A nurse may read their own payout account; an admin may read any. Financial
 * data was previously readable by anyone who knew a nurse id.
 */
function selfOrAdmin(req, _res, next) {
  if (req.principal.role === ROLES.ADMIN) return next();
  if (req.principal.id === req.params.nurseId) return next();
  return next(ApiError.forbidden());
}

router.post(
  "/create-account",
  authenticate,
  authorize(ROLES.NURSE),
  controller.createOnboardingLink,
);

router.get(
  "/account/:nurseId",
  authenticate,
  validate({ params: nurseIdParam }),
  selfOrAdmin,
  controller.getAccountOverview,
);

router.get(
  "/account/:nurseId/login-link",
  authenticate,
  validate({ params: nurseIdParam }),
  selfOrAdmin,
  controller.createLoginLink,
);

router.post(
  "/create-payment-intent",
  authenticate,
  authorize(ROLES.NURSE),
  controller.createAgreementIntent,
);

// After paying, the page asks for confirmation; Stripe is the source of truth.
router.post(
  "/agreement/confirm",
  authenticate,
  authorize(ROLES.NURSE),
  validate({ body: z.object({ paymentIntentId: z.string().regex(/^pi_[A-Za-z0-9_]+$/, "Invalid payment id") }) }),
  controller.confirmAgreement,
);

export default router;
