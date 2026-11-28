import Review from "./reviews.model.js";
import { ApiError } from "@nurseconnect/common";

export async function create({ user, nurse, rating, review }) {
  const existing = await Review.findOne({ user, nurse });
  if (existing) {
    throw ApiError.conflict("You have already reviewed this nurse");
  }

  return Review.create({ user, nurse, rating, review });
}

export function listAll() {
  return Review.find({})
    .populate("user", "name email image role")
    .populate("nurse", "name email image verified")
    .sort({ createdAt: -1 });
}

export function listForNurse(nurseId) {
  return Review.find({ nurse: nurseId })
    .populate("user", "name email image role")
    .sort({ createdAt: -1 });
}
