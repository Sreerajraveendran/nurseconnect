import { Router } from "express";
import jobsRoutes from "./modules/jobs/jobs.routes.js";
import applicationsRoutes from "./modules/applications/applications.routes.js";
import internalRoutes from "./modules/internal/internal.routes.js";

/**
 * The jobs service's public prefixes - the same paths the monolith served,
 * so the gateway switches them over with no frontend change.
 */
const router = Router();

router.use("/job", jobsRoutes); //            job postings
router.use("/api", applicationsRoutes); //    job applications

// Service-to-service only: never routed by the gateway, token-guarded.
router.use("/internal", internalRoutes);

export default router;
