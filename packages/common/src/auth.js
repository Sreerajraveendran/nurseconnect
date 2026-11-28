import jwt from "jsonwebtoken";
import ApiError from "./ApiError.js";
import asyncHandler from "./asyncHandler.js";
import logger from "./logger.js";
import { getRedis } from "./redis.js";

/** Extracts a bearer token from the Authorization header, or null. */
export function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

export function verifyAccessToken(token, secret) {
  try {
    return jwt.verify(token, secret);
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      throw ApiError.unauthorized("Session expired, please sign in again");
    }
    throw ApiError.unauthorized("Invalid authentication token");
  }
}

/**
 * Builds `authenticate` / `optionalAuthenticate` for a service.
 *
 * The token is verified locally (every service shares JWT_SECRET); then
 * `resolvePrincipal(claims)` decides whether the caller is still allowed in.
 * The identity service resolves against its own database; every other service
 * uses `principalFromClaims`, which checks the shared blocked-accounts set.
 */
export function createAuthenticate({ secret, resolvePrincipal = principalFromClaims }) {
  const authenticate = asyncHandler(async (req, _res, next) => {
    const token = extractBearerToken(req);
    if (!token) throw ApiError.unauthorized();

    const claims = verifyAccessToken(token, secret);
    if (!claims.sub || !claims.role) {
      throw ApiError.unauthorized("Malformed authentication token");
    }

    req.principal = await resolvePrincipal(claims);
    next();
  });

  /** Attaches `req.principal` when a valid token is present; never requires one. */
  const optionalAuthenticate = asyncHandler(async (req, res, next) => {
    if (!extractBearerToken(req)) return next();
    return authenticate(req, res, next);
  });

  return { authenticate, optionalAuthenticate };
}

// ------------------------------------------------------- blocked accounts
/**
 * Ids of blocked accounts, kept in one Redis set by the identity service so
 * that every other service can refuse a blocked caller immediately - the same
 * guarantee the monolith gave by re-reading the account on each request -
 * without reaching into the identity database.
 */
const BLOCKED_KEY = "auth:blocked";
let warnedNoRedis = false;

export async function isAccountBlocked(id) {
  const redis = getRedis();
  if (!redis) {
    if (!warnedNoRedis) {
      logger.warn("REDIS_URL is not set: blocked accounts cannot be enforced by this service");
      warnedNoRedis = true;
    }
    return false;
  }
  try {
    return (await redis.sismember(BLOCKED_KEY, String(id))) === 1;
  } catch (error) {
    // Fail closed: letting a blocked account through is worse than a retry.
    logger.error("Blocked-account check failed", error.message);
    throw ApiError.serviceUnavailable("Authentication is temporarily unavailable");
  }
}

/** Identity service: record a block or unblock as it happens. */
export async function setAccountBlocked(id, blocked) {
  const redis = getRedis();
  if (!redis) return;
  if (blocked) await redis.sadd(BLOCKED_KEY, String(id));
  else await redis.srem(BLOCKED_KEY, String(id));
}

/** Identity service, at boot: make the set match the database exactly. */
export async function replaceBlockedAccounts(ids) {
  const redis = getRedis();
  if (!redis) return;
  const tx = redis.multi().del(BLOCKED_KEY);
  if (ids.length > 0) tx.sadd(BLOCKED_KEY, ...ids.map(String));
  await tx.exec();
}

/** Default resolver for services that do not own accounts. */
export async function principalFromClaims(claims) {
  if (await isAccountBlocked(claims.sub)) {
    throw ApiError.forbidden("This account is blocked. Please contact support.");
  }
  return { id: String(claims.sub), role: claims.role };
}
