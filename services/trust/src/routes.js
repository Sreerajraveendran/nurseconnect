import { Router } from "express";
import reviewsRoutes from "./modules/reviews/reviews.routes.js";
import complaintsRoutes from "./modules/complaints/complaints.routes.js";
import experienceRoutes from "./modules/experience/experience.routes.js";

/**
 * The trust service's public prefixes - the same paths the monolith served, so
 * the gateway can switch them over with no frontend change.
 */
const router = Router();

router.use("/ratings", reviewsRoutes);
router.use("/complaint", complaintsRoutes);
router.use("/certificate", experienceRoutes); // experience certificates

export default router;
