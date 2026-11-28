import jwt from "jsonwebtoken";
import env from "../config/env.js";
import { ApiError } from "@nurseconnect/common";

/**
 * Signs the access token. The payload deliberately carries only an id and a
 * role: it is the server's own claim about the caller, and everything else is
 * re-read from the database per request so a stale token cannot carry stale
 * privileges (a blocked user is rejected even with a valid token).
 */
export function signAccessToken({ id, role }) {
  return jwt.sign({ sub: String(id), role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

export function verifyAccessToken(token) {
  try {
    return jwt.verify(token, env.JWT_SECRET);
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      throw ApiError.unauthorized("Session expired, please sign in again");
    }
    throw ApiError.unauthorized("Invalid authentication token");
  }
}

/** Extracts a bearer token from the Authorization header, or null. */
export function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}
