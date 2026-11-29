import { Router } from "express";
import authenticate from "../../middleware/authenticate.js";
import { authorize, authorizeSelfOrAdmin, ROLES, validate } from "@nurseconnect/common";
import { uploadDocument } from "../../middleware/upload.js";
import { authLimiter } from "../../middleware/rateLimit.js";
import * as controller from "./nurses.controller.js";
import {
  agreementSchema,
  blockSchema,
  idParam,
  loginSchema,
  registerSchema,
  updateProfileSchema,
  verifySchema,
} from "./nurses.validation.js";

const router = Router();

// ---------------------------------------------------------------- public
router.post(
  "/register",
  authLimiter,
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
  uploadDocument.fields([
    { name: "image", maxCount: 1 },
    { name: "SSLCcertificate", maxCount: 1 },
    { name: "HScertificate", maxCount: 1 },
    { name: "Nursingcertificate", maxCount: 1 },
    { name: "experienceCertificate", maxCount: 1 },
  ]),
  validate({ params: idParam, body: updateProfileSchema }),
  controller.updateProfile,
);

// The agreement is set when Stripe confirms the agreement fee (consumers.js).
// This manual override is for admins only: a nurse could otherwise set it
// for herself without paying.
router.put(
  "/agreement/:id",
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ params: idParam, body: agreementSchema }),
  controller.setAgreement,
);

// Hospitals browse nurses to staff their jobs; admins moderate them.
router.get(
  "/fetchnurses",
  authenticate,
  authorize(ROLES.ADMIN, ROLES.HOSPITAL, ROLES.USER),
  controller.listAll,
);

// ------------------------------------------------------------------ admin
// Verification and blocking are the moderation controls that the old
// mass-assignment update endpoint let a nurse set on themselves.
router.put(
  "/verify/:id",
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ params: idParam, body: verifySchema }),
  controller.setVerified,
);
router.put(
  "/block/:id",
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ params: idParam, body: blockSchema }),
  controller.setBlocked,
);
router.get("/allnurse", authenticate, authorize(ROLES.ADMIN), controller.count);

router.get("/:id", authenticate, validate({ params: idParam }), controller.getById);

export default router;
