import { Router } from "express";

import usersRoutes from "./modules/users/users.routes.js";
import nursesRoutes from "./modules/nurses/nurses.routes.js";
import { mailRouter, phoneRouter } from "./modules/verification/verification.routes.js";
import internalRoutes from "./modules/internal/internal.routes.js";

/**
 * Mount table for the whole API.
 *
 * The prefixes are the pre-existing public contract (`/home`, `/api`,
 * `/nursePay`, ...) and are kept verbatim so the frontend keeps working. The
 * comments record what each one actually serves, since several names no longer
 * describe their module.
 */
const router = Router();

router.use("/home", usersRoutes); //          recruiters, hospitals, admins
router.use("/nurse", nursesRoutes); //        nurse accounts and profiles
// Moved out; the gateway routes them to their services:
//   /ratings, /complaint, /certificate   -> services/trust    (Phase 1)
//   /payment, /nursePay                  -> services/payments (Phase 2)
//   /notifications, /confirmation,
//   /attendance                          -> services/shifts   (Phase 3)
//   /job, /api                           -> services/jobs     (Phase 4)
router.use("/mail", mailRouter); //           email OTP
router.use("/verif", phoneRouter); //         phone number validation

// Service-to-service only: never routed by the gateway, token-guarded.
router.use("/internal", internalRoutes);

export default router;
