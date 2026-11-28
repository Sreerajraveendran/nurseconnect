import { publishEvent } from "@nurseconnect/common";

/**
 * Tells the realtime service that a shift record changed, so the screens of
 * the two parties (and admins) refresh at once instead of on their next
 * poll. The event carries ids only - each screen re-fetches what it may see.
 *
 *   shift.offer | shift.confirmation | shift.attendance
 */
export function announce(kind, id, { nurse, owner }) {
  return publishEvent(`shift.${kind}`, { id: String(id), nurse, owner });
}
