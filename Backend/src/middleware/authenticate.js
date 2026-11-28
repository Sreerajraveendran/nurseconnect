import { ApiError, createAuthenticate } from "@nurseconnect/common";
import env from "../config/env.js";
import User from "../modules/users/users.model.js";
import Nurse from "../modules/nurses/nurses.model.js";

const NURSE_ROLE = "nurse";

/**
 * Identity owns the accounts, so it resolves the caller against its own
 * database on every request rather than trusting the token body: blocking a
 * user takes effect immediately instead of whenever their token expires.
 * (Other services get the same guarantee from the shared blocked-accounts set.)
 */
async function resolveFromDatabase({ sub: id, role }) {
  const account = role === NURSE_ROLE ? await Nurse.findById(id) : await User.findById(id);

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

  return { id: String(account._id), role: currentRole, account };
}

export const { authenticate, optionalAuthenticate } = createAuthenticate({
  secret: env.JWT_SECRET,
  resolvePrincipal: resolveFromDatabase,
});

export default authenticate;
