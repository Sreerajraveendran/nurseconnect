import { Router } from "express";
import authenticate from "../../middleware/authenticate.js";
import { authorize, ROLES } from "../../middleware/authorize.js";
import validate from "../../middleware/validate.js";
import * as controller from "./jobs.controller.js";
import { blockSchema, createJobSchema, hideSchema, idParam } from "./jobs.validation.js";

const router = Router();

// The job board itself is public - browsing postings needs no account.
router.get("/alljobs", controller.listAll);
router.get(
  "/job/:id",
  validate({ params: idParam }),
  controller.getById,
);

// Only a hospital (or an admin) can post, and the owner is taken from the token.
router.post(
  "/add",
  authenticate,
  authorize(ROLES.HOSPITAL, ROLES.ADMIN),
  validate({ body: createJobSchema }),
  controller.create,
);

router.patch(
  "/:id/hide",
  authenticate,
  authorize(ROLES.HOSPITAL, ROLES.ADMIN),
  validate({ params: idParam, body: hideSchema }),
  controller.setHidden,
);

router.put(
  "/block/:id",
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ params: idParam, body: blockSchema }),
  controller.setBlocked,
);

export default router;
