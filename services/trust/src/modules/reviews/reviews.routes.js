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

// Signed-in callers only, scoped in the controller: a nurse sees the reviews
// about herself; hospitals, recruiters and admins see all (they review
// applicants' ratings). It used to be public - every review of every nurse,
// with reviewer names, to anyone.
router.get("/getreviews", authenticate, controller.listAll);

export default router;
