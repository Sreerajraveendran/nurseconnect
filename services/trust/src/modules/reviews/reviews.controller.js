import { asyncHandler, ROLES } from "@nurseconnect/common";
import * as reviewsService from "./reviews.service.js";

export const create = asyncHandler(async (req, res) => {
  const review = await reviewsService.create({
    // The reviewer is the caller, not whoever the body names.
    user: req.principal.id,
    nurse: req.body.nurse,
    rating: req.body.rating,
    review: req.body.review,
  });
  res.status(201).json({ success: true, data: review });
});

export const listAll = asyncHandler(async (req, res) => {
  const { role, id } = req.principal;
  const reviews = await reviewsService.listAll(role === ROLES.NURSE ? { nurse: id } : {});
  // `total` is the historic key this endpoint returned the list under.
  res.status(200).json({ success: true, total: reviews, data: reviews });
});
