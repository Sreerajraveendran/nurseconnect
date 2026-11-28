import jwt from "jsonwebtoken";
import { verifyAccessToken as verify } from "@nurseconnect/common";
import env from "../config/env.js";

/**
 * Signs the access token. This service (identity) is the only issuer; every
 * service verifies with the shared JWT_SECRET.
 *
 * The payload deliberately carries only an id and a role. Whether the account
 * may still act (not blocked) is checked per request - against the database
 * here, and against the shared blocked-accounts set in other services.
 */
export function signAccessToken({ id, role }) {
  return jwt.sign({ sub: String(id), role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

export const verifyAccessToken = (token) => verify(token, env.JWT_SECRET);

export { extractBearerToken } from "@nurseconnect/common";
