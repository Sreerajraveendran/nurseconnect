/**
 * Frontend configuration, read once from Vite's env.
 *
 * Every API call goes through `src/api/client.js`, which is built on BASE_URL -
 * so this is the single place the API location is defined. Previously nine
 * components hardcoded `http://localhost:5000`, which meant a deployed build
 * still tried to call the developer's machine.
 */
export const BASE_URL = import.meta.env.VITE_BASE_URL ?? "http://localhost:5000";

export const STRIPE_PUBLISHABLE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY ?? "";

/** Absolute URL for a file served from the API's uploads directory. */
export function uploadUrl(filename) {
  if (!filename) return null;
  // Stored values are inconsistent: recruiter images are rooted ("/uploads/x"),
  // nurse media is a bare filename, complaint images are "uploads/x".
  const path = String(filename).replace(/\\/g, "/");
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  if (path.startsWith("/uploads/")) return `${BASE_URL}${path}`;
  if (path.startsWith("uploads/")) return `${BASE_URL}/${path}`;
  return `${BASE_URL}/uploads/${path}`;
}
