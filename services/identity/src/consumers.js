import { logger, subscribeEvents } from "@nurseconnect/common";
import * as nursesService from "./modules/nurses/nurses.service.js";

/**
 * Sets a nurse's agreement once Stripe confirms the agreement fee
 * (`agreement.paid` from the payments service, via the Stripe webhook).
 * Nurses can no longer set it themselves, so it cannot be set without paying.
 *
 * A named, durable queue: the event waits if this service is down.
 */
export const AGREEMENT_QUEUE = "identity.agreement-events";

export async function onAgreementPaid(event) {
  if (!event.nurse) return "no nurse";
  try {
    await nursesService.setAgreement(event.nurse, true);
    return "agreement set";
  } catch (error) {
    if (error?.statusCode === 404) {
      logger.warn(`Agreement paid for unknown nurse ${event.nurse}`);
      return "unknown nurse";
    }
    throw error;
  }
}

export function startConsumers() {
  return subscribeEvents(["agreement.paid"], onAgreementPaid, { queue: AGREEMENT_QUEUE });
}
