import { useEffect, useRef } from "react";
import { getToken } from "../api/client.js";

/**
 * How often screens refresh live data (notifications, confirmations,
 * applications). Each poll is a request against the API's per-IP rate limit
 * (1000 per 15 minutes), so this must stay well above one second: the
 * previous 100 ms - 1 s timers spent that budget in a few minutes and then
 * locked the user out of every screen with 429s.
 */
export const POLL_INTERVAL_MS = 10_000;

/**
 * Calls `fn` now and then every `intervalMs` while the component is mounted.
 *
 * - Skips ticks while the tab is hidden, and refreshes as soon as it is shown.
 * - Skips ticks while signed out (no token): those requests can only 401.
 * - Always calls the latest `fn`, so callers need not memoise it.
 */
export default function usePolling(fn, intervalMs = POLL_INTERVAL_MS) {
  const latest = useRef(fn);
  latest.current = fn;

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "hidden") return;
      if (!getToken()) return;
      latest.current();
    };

    tick();
    const interval = setInterval(tick, intervalMs);
    document.addEventListener("visibilitychange", tick);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [intervalMs]);
}
