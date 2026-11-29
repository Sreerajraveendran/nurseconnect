import Review from "./reviews.model.js";
import { ApiError } from "@nurseconnect/common";
import { attachAccounts } from "../../clients/identity.js";

export async function create({ user, nurse, rating, review }) {
  const existing = await Review.findOne({ user, nurse });
  if (existing) {
    throw ApiError.conflict("You have already reviewed this nurse");
  }

  return Review.create({ user, nurse, rating, review });
}

const REVIEWER = { path: "user", kind: "users", select: "name email image role" };
const REVIEWED = { path: "nurse", kind: "nurses", select: "name email image verified" };

/** `nurse`: only reviews about that nurse; omitted = all. */
export async function listAll({ nurse } = {}) {
  const reviews = await Review.find(nurse ? { nurse } : {}).sort({ createdAt: -1 });
  return attachAccounts(reviews, [REVIEWER, REVIEWED]);
}

export async function listForNurse(nurseId) {
  const reviews = await Review.find({ nurse: nurseId }).sort({ createdAt: -1 });
  return attachAccounts(reviews, [REVIEWER]);
}
