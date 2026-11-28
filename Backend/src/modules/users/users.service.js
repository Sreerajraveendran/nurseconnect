import User from "./users.model.js";
import { ApiError, setAccountBlocked } from "@nurseconnect/common";
import { signAccessToken } from "../../utils/token.js";

const UPDATABLE_FIELDS = ["name", "email", "number", "location", "address", "image"];

/**
 * Creates the account and signs it in, which is what the registration flow
 * expects: the recruiter form navigates straight to the dashboard afterwards.
 */
export async function register(data) {
  const user = await User.create(data);

  return {
    // Re-read through toJSON so the caller never holds the hash.
    user: user.toJSON(),
    token: signAccessToken({ id: user._id, role: user.role }),
  };
}

/**
 * Verifies credentials and issues a token.
 *
 * The failure messages for "no such email" and "wrong password" are identical
 * on purpose: distinguishing them turns the endpoint into an account-existence
 * oracle for anyone enumerating email addresses.
 */
export async function login({ email, password, role }) {
  const user = await User.findOne({ email }).select("+password");
  if (!user) throw ApiError.badRequest("Invalid email or password");

  if (user.role !== role) {
    throw ApiError.forbidden(`This account cannot sign in as "${role}"`);
  }
  if (user.block) {
    throw ApiError.forbidden("This account is blocked. Please contact support.");
  }

  const passwordMatches = await user.verifyPassword(password);
  if (!passwordMatches) throw ApiError.badRequest("Invalid email or password");

  return {
    user: user.toJSON(),
    token: signAccessToken({ id: user._id, role: user.role }),
  };
}

export async function findById(id) {
  const user = await User.findById(id);
  if (!user) throw ApiError.notFound("User not found");
  return user;
}

export async function updateProfile(id, updates) {
  const allowed = {};
  for (const key of UPDATABLE_FIELDS) {
    if (updates[key] !== undefined) allowed[key] = updates[key];
  }

  const user = await User.findByIdAndUpdate(id, allowed, {
    new: true,
    runValidators: true,
  });
  if (!user) throw ApiError.notFound("User not found");
  return user;
}

export async function setBlocked(id, block) {
  const user = await User.findByIdAndUpdate(id, { block }, { new: true });
  if (!user) throw ApiError.notFound("User not found");
  // Other services enforce blocks from the shared set, not this database.
  await setAccountBlocked(user._id, user.block);
  return user;
}

export function listAll() {
  return User.find({}).sort({ createdAt: -1 });
}

export function countByRole(role) {
  return User.countDocuments({ role });
}

/**
 * Fields other services may read about a recruiter, hospital or admin. Each
 * consumer trims this to what it shows (the job board shows the most).
 */
export const PUBLIC_PROFILE_FIELDS = "name email image role location address number";

/** Batch read for other services (via /internal). Never includes the hash. */
export function findPublicProfiles({ ids = [], emails = [] }) {
  const or = [];
  if (ids.length) or.push({ _id: { $in: ids } });
  if (emails.length) or.push({ email: { $in: emails } });
  if (!or.length) return [];
  return User.find({ $or: or }).select(PUBLIC_PROFILE_FIELDS).lean();
}

export async function listBlockedIds() {
  const rows = await User.find({ block: true }).select("_id").lean();
  return rows.map((row) => String(row._id));
}
