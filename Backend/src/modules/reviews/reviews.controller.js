import asyncHandler from "../../utils/asyncHandler.js";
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

export const listAll = asyncHandler(async (_req, res) => {
  const reviews = await reviewsService.listAll();
  // `total` is the historic key this endpoint returned the list under.
  res.status(200).json({ success: true, total: reviews, data: reviews });
});
