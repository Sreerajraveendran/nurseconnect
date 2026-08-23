import { Router } from "express";
import { z } from "zod";
import authenticate from "../../middleware/authenticate.js";
import { authorize, ROLES } from "../../middleware/authorize.js";
import validate, { objectId } from "../../middleware/validate.js";
import { uploadImage } from "../../middleware/upload.js";
import * as controller from "./complaints.controller.js";

const router = Router();

router.post(
  "/create",
  authenticate,
  uploadImage.array("images", 5),
  validate({
    // nurse/user in the body are ignored; the author comes from the token.
    body: z
      .object({ complaint: z.string().trim().min(1, "Complaint text is required") })
      .passthrough(),
  }),
  controller.create,
);

router.get("/all", authenticate, controller.listAll);

router.put(
  "/:id/read",
  authenticate,
  authorize(ROLES.ADMIN),
  validate({
    params: z.object({ id: objectId }),
    body: z.object({ read: z.boolean().nullable() }),
  }),
  controller.setRead,
);

export default router;
