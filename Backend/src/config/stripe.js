import Stripe from "stripe";
import env from "./env.js";

/**
 * The one Stripe client for the process, built from validated config.
 *
 * The key was previously pasted as a literal into two route files, which put a
 * live secret in version control and meant rotating it required a code change.
 */
const stripe = new Stripe(env.STRIPE_SECRET_KEY, {
  maxNetworkRetries: 2,
  timeout: 20_000,
});

export default stripe;
