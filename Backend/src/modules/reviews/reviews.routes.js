import { Router } from "express";
import { z } from "zod";
import authenticate from "../../middleware/authenticate.js";
import { authorize, ROLES, validate, objectId } from "@nurseconnect/common";
import * as controller from "./reviews.controller.js";

const router = Router();

router.post(
  "/create",
  authenticate,
  authorize(ROLES.HOSPITAL, ROLES.USER, ROLES.ADMIN),
  validate({
    body: z.object({
      nurse: objectId,
      rating: z.coerce.number().int().min(1).max(5),
      review: z.string().trim().max(2000).optional(),
    }),
  }),
  controller.create,
);

// Ratings are shown on public nurse profiles.
router.get("/getreviews", controller.listAll);

export default router;
