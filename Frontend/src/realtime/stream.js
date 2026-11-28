import api, { getToken } from "../api/client.js";
import { BASE_URL } from "../config/env.js";

/**
 * One Server-Sent Events connection per tab to the realtime service, shared
 * by every screen that wants live updates.
 *
 * The stream carries only "something changed" signals -
 * `{ kind: "offer" | "confirmation" | "attendance" | "application", id }` -
 * and each screen re-fetches through its normal, access-checked API.
 *
 * Login: EventSource cannot send the bearer token, so each connection first
 * trades it for a one-time ticket (POST /events/ticket). After any drop the
 * connection is re-opened with a fresh ticket, and every listener is told to
 * re-fetch, since changes may have happened while it was down.
 */
const listeners = new Set(); // { kinds: Set<string>, onChange: fn }
let source = null;
let connecting = false;
let retryMs = 2000;
let retryTimer = null;
let hadConnection = false;

function notify(kind) {
  for (const listener of listeners) {
    if (kind === "*" || listener.kinds.has(kind)) listener.onChange();
  }
}

function scheduleReconnect() {
  if (retryTimer || listeners.size === 0) return;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    connect();
  }, retryMs);
  retryMs = Math.min(retryMs * 2, 60_000);
}

async function connect() {
  if (source || connecting || listeners.size === 0 || !getToken()) return;
  connecting = true;
  try {
    const { data } = await api.post("/events/ticket");
    if (listeners.size === 0 || !getToken()) return;

    source = new EventSource(`${BASE_URL}/events/stream?ticket=${data.ticket}`);
    source.addEventListener("ready", () => {
      retryMs = 2000;
      // Reconnected after a drop: catch up on anything missed meanwhile.
      if (hadConnection) notify("*");
      hadConnection = true;
    });
    source.addEventListener("change", (event) => {
      try {
        notify(JSON.parse(event.data).kind);
      } catch {
        /* ignore malformed events */
      }
    });
    // The ticket is single-use, so the browser's own auto-reconnect cannot
    // work: close and re-open with a new ticket instead.
    source.onerror = () => {
      source?.close();
      source = null;
      scheduleReconnect();
    };
  } catch {
    scheduleReconnect();
  } finally {
    connecting = false;
  }
}

/** Closes the stream (sign-out). Listeners stay registered for the next login. */
export function stopStream() {
  clearTimeout(retryTimer);
  retryTimer = null;
  source?.close();
  source = null;
  hadConnection = false;
}

/**
 * Calls `onChange` whenever a change of one of `kinds` arrives. Opens the
 * stream on first use (when signed in); returns an unsubscribe function.
 */
export function onLiveChange(kinds, onChange) {
  const listener = { kinds: new Set(kinds), onChange };
  listeners.add(listener);
  connect();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) stopStream();
  };
}

/** For screens mounting after sign-in: (re)open the stream if needed. */
export function ensureStream() {
  connect();
}
