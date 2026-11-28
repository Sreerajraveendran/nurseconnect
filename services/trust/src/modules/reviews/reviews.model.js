import mongoose from "mongoose";

/**
 * `user` and `nurse` are ids of accounts owned by the identity service. There
 * is no `ref`: they live in another database, and responses attach the
 * account details through the identity client instead of populate().
 */
const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    nurse: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    rating: { type: Number, min: 1, max: 5, required: true },
    review: { type: String },
  },
  { timestamps: true },
);

/**
 * Non-unique on purpose. "One review per reviewer per nurse" is enforced in the
 * service layer instead, because existing data already contains duplicate
 * (user, nurse) pairs - a unique index would fail to build against it, and
 * cleaning that up is a data decision, not a schema one.
 */
reviewSchema.index({ user: 1, nurse: 1 });

const Review = mongoose.model("n_review", reviewSchema);

export default Review;
