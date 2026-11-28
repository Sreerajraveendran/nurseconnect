import { Router } from "express";
import { z } from "zod";
import authenticate from "../../middleware/authenticate.js";
import { authorize, ROLES, validate, objectId } from "@nurseconnect/common";
import { uploadDocument } from "../../middleware/upload.js";
import * as controller from "./experience.controller.js";

const router = Router();

router.post(
  "/request",
  authenticate,
  authorize(ROLES.NURSE),
  validate({
    body: z.object({
      email: z.string().trim().toLowerCase().email().optional(),
      optionaldata: z.string().optional(),
    }),
  }),
  controller.create,
);

router.get(
  "/allRequests",
  authenticate,
  authorize(ROLES.ADMIN, ROLES.NURSE),
  controller.listAll,
);

// Only an admin issues the signed certificate.
router.put(
  "/update/:id",
  authenticate,
  authorize(ROLES.ADMIN),
  uploadDocument.single("certificate"),
  validate({
    params: z.object({ id: objectId }),
    body: z.object({ optionaldata: z.string().optional() }).strict(),
  }),
  controller.update,
);

export default router;
