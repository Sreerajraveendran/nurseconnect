import { Router } from "express";
import { ApiError, asyncHandler, isAccountBlocked, logger } from "@nurseconnect/common";
import authenticate from "./middleware/authenticate.js";
import { issueTicket, redeemTicket, TICKET_TTL_SECONDS } from "./tickets.js";
import { addConnection } from "./hub.js";

/** Comment line sent periodically so proxies keep the idle stream open. */
export const HEARTBEAT_MS = 25_000;

const router = Router();

/**
 * POST /events/ticket - exchange the bearer token for a one-time stream
 * ticket (see tickets.js for why the stream does not take the token itself).
 */
router.post(
  "/ticket",
  authenticate,
  asyncHandler(async (req, res) => {
    const ticket = await issueTicket(req.principal);
    res.status(200).json({ ticket, expiresIn: TICKET_TTL_SECONDS });
  }),
);

/**
 * GET /events/stream?ticket=... - Server-Sent Events. Sends
 *   event: ready    once connected
 *   event: change   { kind: "offer"|"confirmation"|"attendance"|"application", id, at }
 * for every change that concerns the caller; the page then re-fetches.
 */
router.get(
  "/stream",
  asyncHandler(async (req, res) => {
    const principal = await redeemTicket(req.query.ticket);
    if (!principal) throw ApiError.unauthorized("Stream ticket is missing, used or expired");
    // The ticket may be up to a minute old: re-check the account.
    if (await isAccountBlocked(principal.id)) {
      throw ApiError.forbidden("This account is blocked. Please contact support.");
    }

    res.status(200).set({
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      // Tells nginx not to buffer this response.
      "X-Accel-Buffering": "no",
    });
    res.flushHeaders();

    const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    // Reconnect delay hint for the browser.
    res.write("retry: 5000\n\n");
    send("ready", { at: new Date().toISOString() });

    const remove = addConnection(principal, send);
    const heartbeat = setInterval(() => res.write(": ping\n\n"), HEARTBEAT_MS);
    heartbeat.unref();
    logger.debug(`Realtime stream opened for ${principal.role} ${principal.id}`);

    req.on("close", () => {
      clearInterval(heartbeat);
      remove();
    });
  }),
);

export default router;
