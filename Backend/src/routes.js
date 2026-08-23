import { Router } from "express";

import usersRoutes from "./modules/users/users.routes.js";
import nursesRoutes from "./modules/nurses/nurses.routes.js";
import jobsRoutes from "./modules/jobs/jobs.routes.js";
import applicationsRoutes from "./modules/applications/applications.routes.js";
import notificationsRoutes from "./modules/notifications/notifications.routes.js";
import confirmationsRoutes from "./modules/confirmations/confirmations.routes.js";
import attendanceRoutes from "./modules/attendance/attendance.routes.js";
import paymentsRoutes from "./modules/payments/payments.routes.js";
import payoutsRoutes from "./modules/payouts/payouts.routes.js";
import experienceRoutes from "./modules/experience/experience.routes.js";
import reviewsRoutes from "./modules/reviews/reviews.routes.js";
import complaintsRoutes from "./modules/complaints/complaints.routes.js";
import { mailRouter, phoneRouter } from "./modules/verification/verification.routes.js";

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
router.use("/job", jobsRoutes); //            job postings
router.use("/api", applicationsRoutes); //    job applications
router.use("/notifications", notificationsRoutes);
router.use("/confirmation", confirmationsRoutes);
router.use("/attendance", attendanceRoutes);
router.use("/payment", paymentsRoutes); //    charging for a shift
router.use("/nursePay", payoutsRoutes); //    Stripe Connect payouts
router.use("/certificate", experienceRoutes); // experience certificates
router.use("/ratings", reviewsRoutes);
router.use("/complaint", complaintsRoutes);
router.use("/mail", mailRouter); //           email OTP
router.use("/verif", phoneRouter); //         phone number validation

export default router;
