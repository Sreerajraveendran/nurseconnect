import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { extractBearerToken, verifyAccessToken } from "../utils/token.js";
import User from "../modules/users/users.model.js";
import Nurse from "../modules/nurses/nurses.model.js";

const NURSE_ROLE = "nurse";

/**
 * Resolves the caller from their bearer token and attaches `req.principal`.
 *
 * The account is re-read from the database on every request rather than trusted
 * from the token body, so blocking a user takes effect immediately instead of
 * whenever their token happens to expire.
 */
export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req);
  if (!token) throw ApiError.unauthorized();

  const payload = verifyAccessToken(token);
  const { sub: id, role } = payload;

  if (!id || !role) throw ApiError.unauthorized("Malformed authentication token");

  const account =
    role === NURSE_ROLE
      ? await Nurse.findById(id)
      : await User.findById(id);

  if (!account) throw ApiError.unauthorized("Account no longer exists");

  // `block` on User, `blocked` on Nurse - the two schemas disagree, so check both.
  if (account.block === true || account.blocked === true) {
    throw ApiError.forbidden("This account is blocked. Please contact support.");
  }

  // A role change since the token was issued invalidates it.
  const currentRole = role === NURSE_ROLE ? NURSE_ROLE : account.role;
  if (currentRole !== role) {
    throw ApiError.unauthorized("Session is no longer valid, please sign in again");
  }

  req.principal = { id: String(account._id), role: currentRole, account };
  next();
});

/**
 * Attaches `req.principal` when a valid token is present but does not require
 * one. For endpoints that return richer data to signed-in callers.
 */
export const optionalAuthenticate = asyncHandler(async (req, res, next) => {
  if (!extractBearerToken(req)) return next();
  return authenticate(req, res, next);
});

export default authenticate;
