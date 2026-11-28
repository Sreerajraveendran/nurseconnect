import { logger, ROLES } from "@nurseconnect/common";

/**
 * The browsers connected to this instance, and delivery of change events to
 * the right ones: the nurse and the hospital ("owner") named on the event,
 * plus every connected admin. Every instance receives every event (fan-out
 * queue) and writes it to its own connections.
 */
const byAccount = new Map(); // account id -> Set<connection>
const admins = new Set();

/** Event routing key -> the kind of data the browser should refresh. */
const KIND_BY_TYPE = {
  "shift.offer": "offer",
  "shift.confirmation": "confirmation",
  "shift.attendance": "attendance",
  "jobs.application": "application",
};

export function addConnection(principal, send) {
  const connection = { principal, send };
  if (!byAccount.has(principal.id)) byAccount.set(principal.id, new Set());
  byAccount.get(principal.id).add(connection);
  if (principal.role === ROLES.ADMIN) admins.add(connection);
  return () => {
    byAccount.get(principal.id)?.delete(connection);
    if (byAccount.get(principal.id)?.size === 0) byAccount.delete(principal.id);
    admins.delete(connection);
  };
}

export function connectionCount() {
  let total = 0;
  for (const set of byAccount.values()) total += set.size;
  return total;
}

export function deliver(event) {
  const kind = KIND_BY_TYPE[event.type];
  if (!kind) return 0;

  const recipients = new Set(admins);
  for (const id of [event.nurse, event.owner]) {
    for (const connection of byAccount.get(String(id)) ?? []) recipients.add(connection);
  }

  // Ids only: each screen re-fetches through its normal, access-checked API.
  const payload = { kind, id: event.id, at: event.at };
  for (const connection of recipients) {
    try {
      connection.send("change", payload);
    } catch (error) {
      logger.warn("Dropping a broken realtime connection", error.message);
    }
  }
  return recipients.size;
}
