import { useSystem } from "../../../test-support/system.js";

export {
  apply,
  bearer,
  createAdmin,
  createJob,
  registerNurse,
  registerRecruiter,
} from "../../../Backend/test/helpers.js";

/**
 * Payments with the services it calls - identity (accounts, Stripe account
 * ids) and jobs (job details) - over real HTTP; see test-support/system.js.
 * Every request goes through the test-side gateway, so `api` and
 * `monolithApi` are the same router (kept as two names for readability).
 */
export function useServices() {
  const { api, app, stop } = useSystem(["jobs", "payments"]);
  return {
    api,
    monolithApi: api,
    paymentsApi: () => app("payments"),
    stopMonolith: () => stop("identity"),
  };
}
