import Nurse from "./nurses.model.js";
import ApiError from "../../utils/ApiError.js";
import { signAccessToken } from "../../utils/token.js";
import { ROLES } from "../../middleware/authorize.js";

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
export const setBlocked = (id, blocked) => setFlag(id, "blocked", blocked);
export const setAgreement = (id, agreement) => setFlag(id, "agreement", agreement);

export function listAll() {
  return Nurse.find({}).sort({ createdAt: -1 });
}

export function count() {
  return Nurse.countDocuments();
}

export async function attachStripeAccount(id, stripeAccountId) {
  return setFlag(id, "stripeAccountId", stripeAccountId);
}
