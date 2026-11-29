import { Router } from "express";
import { z } from "zod";
import authenticate from "../../middleware/authenticate.js";
import { authorize, ROLES, validate, objectId } from "@nurseconnect/common";
import * as controller from "./attendance.controller.js";

const router = Router();

const idParam = z.object({ id: objectId });

router.post(
  "/create",
  authenticate,
  authorize(ROLES.HOSPITAL, ROLES.ADMIN),
  validate({
    body: z.object({
      attendanceData: objectId,
      attendance: z.boolean().optional(),
    }),
  }),
  controller.create,
);

router.get("/allAttendance", authenticate, controller.listAll);

// Shifts are marked paid by the Stripe webhook (consumers.js). This manual
// override is for admins only: a hospital could otherwise mark a shift paid
// without paying.
router.put(
  "/:id/payment",
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ params: idParam, body: z.object({ payment: z.boolean() }) }),
  controller.setPaymentFlag,
);

// Kept last: a bare "/:id" would otherwise capture "/allAttendance".
router.get("/:id", authenticate, validate({ params: idParam }), controller.getById);

export default router;
