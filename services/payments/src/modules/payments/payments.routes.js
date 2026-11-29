import { Router } from "express";
import { z } from "zod";
import authenticate from "../../middleware/authenticate.js";
import { authorize, ROLES, validate, objectId } from "@nurseconnect/common";
import * as controller from "./payments.controller.js";

const router = Router();

router.post(
  "/create",
  authenticate,
  authorize(ROLES.HOSPITAL, ROLES.USER, ROLES.ADMIN),
  validate({
    body: z.object({
      nurse: objectId,
      job: objectId.optional(),
      // The attendance record this pays for (marked paid once Stripe confirms).
      attendance: objectId.optional(),
      amount: z.coerce.number().positive("Amount must be greater than zero"),
      currency: z.string().length(3).toLowerCase().default("inr"),
    }),
  }),
  controller.createIntent,
);

// The status is read back from Stripe, so no body is accepted here.
router.put(
  "/update-status/:paymentId",
  authenticate,
  validate({ params: z.object({ paymentId: objectId }) }),
  controller.syncStatus,
);

router.get("/paymentHistory", authenticate, controller.history);

router.get(
  "/details",
  authenticate,
  authorize(ROLES.ADMIN),
  controller.platformSummary,
);

export default router;
