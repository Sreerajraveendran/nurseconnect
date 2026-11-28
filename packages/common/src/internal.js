import crypto from "node:crypto";
import ApiError from "./ApiError.js";
import logger from "./logger.js";

/**
 * Service-to-service calls.
 *
 * Internal routes live under /internal on each service, are never routed by
 * the public gateway, and additionally require the shared INTERNAL_API_TOKEN
 * in the X-Internal-Token header.
 */
export const INTERNAL_TOKEN_HEADER = "x-internal-token";

function sameSecret(a, b) {
  const left = crypto.createHash("sha256").update(String(a)).digest();
  const right = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(left, right);
}

/** Guards an internal router. 404 rather than 401 so the routes stay invisible. */
export function requireInternalToken(expected) {
  return function internalOnly(req, _res, next) {
    const provided = req.headers[INTERNAL_TOKEN_HEADER];
    if (!expected || !provided || !sameSecret(provided, expected)) {
      return next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
    }
    return next();
  };
}

/**
 * A small JSON client for another service's internal API. Failures surface as
 * a 503 ApiError so callers get a clean "temporarily unavailable" response;
 * a non-2xx answer also carries `error.upstreamStatus`.
 *
 *   const identity = createInternalClient({ name: "identity", baseUrl, token });
 *   const result = await identity.post("/internal/accounts/lookup", { userIds });
 */
export function createInternalClient({ name, baseUrl, token, timeoutMs = 3000 }) {
  async function request(method, path, body) {
    let response;
    try {
      response = await fetch(new URL(path, baseUrl), {
        method,
        headers: {
          "content-type": "application/json",
          [INTERNAL_TOKEN_HEADER]: token ?? "",
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      logger.error(`${name} ${method} ${path} failed: ${error.message}`);
      throw ApiError.serviceUnavailable(`The ${name} service is unavailable`);
    }

    if (!response.ok) {
      logger.error(`${name} ${method} ${path} -> ${response.status}`);
      const error = ApiError.serviceUnavailable(`The ${name} service is unavailable`);
      // Lets callers treat e.g. a 404 ("no such record") differently from an outage.
      error.upstreamStatus = response.status;
      throw error;
    }
    return response.json();
  }

  return {
    get: (path) => request("GET", path),
    post: (path, body) => request("POST", path, body),
    put: (path, body) => request("PUT", path, body),
  };
}
