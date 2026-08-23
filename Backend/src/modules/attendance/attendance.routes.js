import { Router } from "express";
import { z } from "zod";
import authenticate from "../../middleware/authenticate.js";
import { authorize, ROLES } from "../../middleware/authorize.js";
import validate, { objectId } from "../../middleware/validate.js";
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

router.put(
  "/:id/payment",
  authenticate,
  authorize(ROLES.HOSPITAL, ROLES.ADMIN),
  validate({ params: idParam, body: z.object({ payment: z.boolean() }) }),
  controller.setPaymentFlag,
);

// Kept last: a bare "/:id" would otherwise capture "/allAttendance".
router.get("/:id", authenticate, validate({ params: idParam }), controller.getById);

export default router;
