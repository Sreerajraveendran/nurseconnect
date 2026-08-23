import { Router } from "express";
import { z } from "zod";
import authenticate from "../../middleware/authenticate.js";
import validate, { objectId } from "../../middleware/validate.js";
import * as controller from "./confirmations.controller.js";

const router = Router();

const decision = z.enum(["Pending", "Accepted", "Rejected"]);

router.post(
  "/decision",
  authenticate,
  validate({
    body: z.object({
      notificationdata: objectId,
      confirms: decision.optional(),
    }),
  }),
  controller.create,
);

router.get("/allConfirmation", authenticate, controller.listAll);

router.patch(
  "/:id/update",
  authenticate,
  validate({
    params: z.object({ id: objectId }),
    body: z
      .object({ confirms: decision.optional(), hidden: z.boolean().optional() })
      .refine((body) => Object.keys(body).length > 0, {
        message: "Provide confirms and/or hidden",
      }),
  }),
  controller.update,
);

export default router;
