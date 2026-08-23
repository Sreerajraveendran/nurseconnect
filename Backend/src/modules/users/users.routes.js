import { Router } from "express";
import authenticate from "../../middleware/authenticate.js";
import { authorize, authorizeSelfOrAdmin, ROLES } from "../../middleware/authorize.js";
import validate from "../../middleware/validate.js";
import { uploadImage } from "../../middleware/upload.js";
import { authLimiter } from "../../middleware/rateLimit.js";
import * as controller from "./users.controller.js";
import {
  blockSchema,
  idParam,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from "./users.validation.js";

const router = Router();

// ---------------------------------------------------------------- public
router.post(
  "/register",
  authLimiter,
  uploadImage.single("image"),
  validate({ body: registerSchema }),
  controller.register,
);

router.post("/login", authLimiter, validate({ body: loginSchema }), controller.login);

// ------------------------------------------------------------ authenticated
router.get("/me", authenticate, controller.me);

router.put(
  "/update/:id",
  authenticate,
  authorizeSelfOrAdmin("id"),
  uploadImage.single("image"),
  validate({ params: idParam, body: updateProfileSchema }),
  controller.updateProfile,
);

// ------------------------------------------------------------------ admin
router.get("/allusers", authenticate, authorize(ROLES.ADMIN), controller.countUsers);
router.get(
  "/allhospitals",
  authenticate,
  authorize(ROLES.ADMIN),
  controller.countHospitals,
);
router.get("/totalUsers", authenticate, authorize(ROLES.ADMIN), controller.listAll);
router.put(
  "/block/:id",
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ params: idParam, body: blockSchema }),
  controller.setBlocked,
);

// Parameterised catch-all stays last so it cannot shadow the literal routes above.
router.get(
  "/:id",
  authenticate,
  validate({ params: idParam }),
  controller.getById,
);

export default router;
