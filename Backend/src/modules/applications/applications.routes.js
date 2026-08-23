import { Router } from "express";
import { z } from "zod";
import authenticate from "../../middleware/authenticate.js";
import { authorize, ROLES } from "../../middleware/authorize.js";
import validate, { objectId } from "../../middleware/validate.js";
import * as controller from "./applications.controller.js";

const router = Router();

const idParam = z.object({ id: objectId });

router.post(
  "/application",
  authenticate,
  authorize(ROLES.NURSE),
  // nurseId is intentionally ignored if sent - it comes from the token.
  validate({ body: z.object({ jobId: objectId }).passthrough() }),
  controller.apply,
);

router.get("/allapplications", authenticate, controller.listAll);

router.get(
  "/application-counts",
  authenticate,
  authorize(ROLES.ADMIN, ROLES.HOSPITAL),
  controller.counts,
);

router.patch(
  "/:id/accepted",
  authenticate,
  authorize(ROLES.ADMIN, ROLES.HOSPITAL),
  validate({
    params: idParam,
    body: z.object({ accepted: z.enum(["Pending", "Accepted", "Rejected"]) }),
  }),
  controller.setAccepted,
);

router.patch(
  "/:id/disabled",
  authenticate,
  authorize(ROLES.ADMIN, ROLES.HOSPITAL),
  validate({ params: idParam, body: z.object({ disabled: z.boolean() }) }),
  controller.setDisabled,
);

export default router;
