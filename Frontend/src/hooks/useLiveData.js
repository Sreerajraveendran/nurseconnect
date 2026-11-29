import { useEffect, useRef } from "react";
import { getToken } from "../api/client.js";
import { ensureStream, onLiveChange } from "../realtime/stream.js";

/**
 * Safety-net refresh, only for a change event the live stream silently
 * missed. Changes normally arrive within a second over the stream, and a
 * reconnect, a page load or the tab coming back into view each re-fetch at
 * once - so this can be slow (it was 60 s; the old polling was 10 s).
 */
export const FALLBACK_REFRESH_MS = 5 * 60_000;

/**
 * Keeps a screen's data live:
 *   - fetches now,
 *   - re-fetches whenever the realtime service reports a change of one of
 *     `kinds` ("offer" | "confirmation" | "attendance" | "application") that
 *     concerns the signed-in user,
 *   - and re-fetches every FALLBACK_REFRESH_MS as a safety net.
 * Skipped while signed out or while the tab is hidden; a tab coming back into
 * view refreshes at once.
 */
export default function useLiveData(fetch, kinds = []) {
  const latest = useRef(fetch);
  latest.current = fetch;
  const kindsKey = kinds.join(",");

  useEffect(() => {
    let pending = null;
    const refresh = () => {
      if (!getToken() || document.visibilityState === "hidden") return;
      // Coalesce bursts (e.g. accept + offer + confirmation in one click).
      clearTimeout(pending);
      pending = setTimeout(() => latest.current(), 150);
    };

    latest.current();
    ensureStream();
    const unsubscribe = onLiveChange(kindsKey ? kindsKey.split(",") : [], refresh);
    const fallback = setInterval(refresh, FALLBACK_REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      unsubscribe();
      clearTimeout(pending);
      clearInterval(fallback);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [kindsKey]);
}
