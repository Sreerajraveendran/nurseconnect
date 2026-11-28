import Nurse from "./nurses.model.js";
import { ApiError, ROLES, setAccountBlocked } from "@nurseconnect/common";
import { signAccessToken } from "../../utils/token.js";

/**
 * Profile fields a nurse may set on themselves. Certificate/image filenames are
 * added by the controller from the upload result, never read from the body.
 */
const SELF_UPDATABLE_FIELDS = [
  "name",
  "phone",
  "address",
  "about",
  "experience",
  "SSLCmark",
  "SSLCschool",
  "HSmark",
  "HSschool",
  "Nursingmark",
  "Nursingcollege",
  "softskill",
  "registered",
  "image",
  "SSLCcertificate",
  "HScertificate",
  "Nursingcertificate",
  "experienceCertificate",
];

/** Creates the account and signs it in, mirroring the recruiter flow. */
export async function register(data) {
  const nurse = await Nurse.create(data);

  return {
    nurse: nurse.toJSON(),
    token: signAccessToken({ id: nurse._id, role: ROLES.NURSE }),
  };
}

export async function login({ email, password }) {
  const nurse = await Nurse.findOne({ email }).select("+password");
  if (!nurse) throw ApiError.badRequest("Invalid email or password");

  if (nurse.blocked) {
    throw ApiError.forbidden("This account is blocked. Please contact support.");
  }

  const passwordMatches = await nurse.verifyPassword(password);
  if (!passwordMatches) throw ApiError.badRequest("Invalid email or password");

  return {
    nurse: nurse.toJSON(),
    token: signAccessToken({ id: nurse._id, role: ROLES.NURSE }),
  };
}

export async function findById(id) {
  const nurse = await Nurse.findById(id);
  if (!nurse) throw ApiError.notFound("Nurse not found");
  return nurse;
}

export async function updateProfile(id, updates) {
  const allowed = {};
  for (const key of SELF_UPDATABLE_FIELDS) {
    if (updates[key] !== undefined) allowed[key] = updates[key];
  }

  const nurse = await Nurse.findByIdAndUpdate(id, allowed, {
    new: true,
    runValidators: true,
  });
  if (!nurse) throw ApiError.notFound("Nurse not found");
  return nurse;
}

/** Single writer for the admin-only moderation flags. */
async function setFlag(id, flag, value) {
  const nurse = await Nurse.findByIdAndUpdate(id, { [flag]: value }, { new: true });
  if (!nurse) throw ApiError.notFound("Nurse not found");
  return nurse;
}

export const setVerified = (id, verified) => setFlag(id, "verified", verified);
export async function setBlocked(id, blocked) {
  const nurse = await setFlag(id, "blocked", blocked);
  // Other services enforce blocks from the shared set, not this database.
  await setAccountBlocked(nurse._id, nurse.blocked);
  return nurse;
}
export const setAgreement = (id, agreement) => setFlag(id, "agreement", agreement);

export function listAll() {
  return Nurse.find({}).sort({ createdAt: -1 });
}

export function count() {
  return Nurse.countDocuments();
}

/**
 * The payout-facing view of a nurse, for the payments and payouts modules.
 * Returns null rather than throwing so callers choose their own 404 message.
 *
 * The payments service reads and writes this through the identity internal
 * API (/internal/nurses/:id/payout-profile and /stripe-account). The id stays
 * on the nurse record because the frontend reads it from /nurse/me.
 */
export async function findPayoutProfile(id) {
  const nurse = await Nurse.findById(id).select("name email stripeAccountId");
  if (!nurse) return null;
  return {
    id: String(nurse._id),
    name: nurse.name,
    email: nurse.email,
    stripeAccountId: nurse.stripeAccountId ?? null,
  };
}

export async function attachStripeAccount(id, stripeAccountId) {
  return setFlag(id, "stripeAccountId", stripeAccountId);
}

/**
 * Fields other services may read about a nurse; each consumer trims this to
 * what it shows. `createdAt` is the join date: the experience certificate
 * states the tenure "from <joined> to <requested>". `about`/`softskill` are
 * shown on applications, `stripeAccountId` on attendance.
 */
export const PUBLIC_PROFILE_FIELDS =
  "name email phone image verified experience createdAt about softskill stripeAccountId";

/** Batch read for other services (via /internal). Never includes the hash. */
export function findPublicProfiles({ ids = [], emails = [] }) {
  const or = [];
  if (ids.length) or.push({ _id: { $in: ids } });
  if (emails.length) or.push({ email: { $in: emails } });
  if (!or.length) return [];
  return Nurse.find({ $or: or }).select(PUBLIC_PROFILE_FIELDS).lean();
}

export async function listBlockedIds() {
  const rows = await Nurse.find({ blocked: true }).select("_id").lean();
  return rows.map((row) => String(row._id));
}
