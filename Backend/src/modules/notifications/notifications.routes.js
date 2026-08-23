import { Router } from "express";
import { z } from "zod";
import authenticate from "../../middleware/authenticate.js";
import { authorize, ROLES } from "../../middleware/authorize.js";
import validate, { objectId } from "../../middleware/validate.js";
import * as controller from "./notifications.controller.js";

const router = Router();

const idParam = z.object({ id: objectId });

const createSchema = z.object({
  notificationdata: objectId,
  description: z.string().min(1, "Description is required"),
  otp: z.coerce.number().int(),
  date: z.coerce.date(),
  accepted: z.boolean().optional(),
  read: z.boolean().nullable().optional(),
});

router.post(
  "/createNotification",
  authenticate,
  authorize(ROLES.HOSPITAL, ROLES.ADMIN),
  validate({ body: createSchema }),
  controller.create,
);

router.get("/getnotifications", authenticate, controller.listAll);

router.patch(
  "/:id/read",
  authenticate,
  validate({ params: idParam, body: z.object({ read: z.boolean().nullable() }) }),
  controller.setRead,
);

router.put(
  "/:id/attendance",
  authenticate,
  authorize(ROLES.HOSPITAL, ROLES.ADMIN),
  validate({ params: idParam, body: z.object({ attendance: z.boolean() }) }),
  controller.setAttendance,
);

router.put(
  "/:id/report",
  authenticate,
  authorize(ROLES.HOSPITAL, ROLES.ADMIN),
  validate({ params: idParam, body: z.object({ report: z.boolean() }) }),
  controller.setReport,
);

export default router;
