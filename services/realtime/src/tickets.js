import crypto from "node:crypto";
import { getRedis } from "@nurseconnect/common";

/**
 * One-time stream tickets.
 *
 * A browser's EventSource cannot send an Authorization header, and a JWT in
 * the stream URL would end up in access logs. So the page first exchanges
 * its token for a random ticket (normal authenticated request), then opens
 * the stream with that ticket. A ticket works once and expires in 60 s, so
 * a logged URL is useless.
 *
 * Kept in Redis (shared by every realtime instance); in process memory when
 * REDIS_URL is unset.
 */
export const TICKET_TTL_SECONDS = 60;
const key = (ticket) => `rt:ticket:${ticket}`;
const memory = new Map();

export async function issueTicket(principal) {
  const ticket = crypto.randomBytes(32).toString("hex");
  const value = JSON.stringify({ id: principal.id, role: principal.role });
  const redis = getRedis();
  if (redis) {
    await redis.set(key(ticket), value, "EX", TICKET_TTL_SECONDS);
  } else {
    memory.set(ticket, { value, expiresAt: Date.now() + TICKET_TTL_SECONDS * 1000 });
  }
  return ticket;
}

/** The ticket's principal, consuming the ticket; null if unknown or expired. */
export async function redeemTicket(ticket) {
  if (typeof ticket !== "string" || !/^[0-9a-f]{64}$/.test(ticket)) return null;
  const redis = getRedis();
  let value = null;
  if (redis) {
    const [[, stored]] = await redis.multi().get(key(ticket)).del(key(ticket)).exec();
    value = stored;
  } else {
    const entry = memory.get(ticket);
    memory.delete(ticket);
    if (entry && entry.expiresAt > Date.now()) value = entry.value;
  }
  return value ? JSON.parse(value) : null;
}
