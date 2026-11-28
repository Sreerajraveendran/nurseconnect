import { Router } from "express";
import notificationsRoutes from "./modules/notifications/notifications.routes.js";
import confirmationsRoutes from "./modules/confirmations/confirmations.routes.js";
import attendanceRoutes from "./modules/attendance/attendance.routes.js";

/**
 * The shifts service's public prefixes - the same paths the monolith served,
 * so the gateway switches them over with no frontend change.
 */
const router = Router();

router.use("/notifications", notificationsRoutes); // shift offers with OTP
router.use("/confirmation", confirmationsRoutes); //  nurse accepts / rejects
router.use("/attendance", attendanceRoutes);

export default router;
