import { Router } from "express";
import paymentsRoutes from "./modules/payments/payments.routes.js";
import payoutsRoutes from "./modules/payouts/payouts.routes.js";

/**
 * The payments service's public prefixes - the same paths the monolith
 * served, so the gateway switches them over with no frontend change.
 */
const router = Router();

router.use("/payment", paymentsRoutes); //    charging for a shift
router.use("/nursePay", payoutsRoutes); //    Stripe Connect payouts

export default router;
