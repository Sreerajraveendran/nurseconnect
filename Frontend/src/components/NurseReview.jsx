import React, { useState } from 'react';
import { toast, ToastContainer } from 'react-toastify';
import { Star, SendHorizonal } from 'lucide-react';
import 'react-toastify/dist/ReactToastify.css';
import { FaStar, FaRegStar } from 'react-icons/fa';

const NurseReview = ({ nurseId, userId, onSubmitReview }) => {
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [review, setFeedback] = useState('');
    const [submitting, setSubmitting] = useState(false);

    /**
     * Waits for the server's answer before saying anything. This used to show
     * "submitted" immediately and clear the form whatever happened - so a
     * refused review ("already reviewed") or an unreachable service looked
     * like a success and the review was silently lost.
     */
    const handleSubmit = async () => {
        if (rating === 0) {
            toast.error("Please provide both rating .");
            return;
        }
        if (!onSubmitReview || submitting) return;

        const reviewData = {
            userId,
            nurseId,
            rating,
            review,
        };

        setSubmitting(true);
        let result;
        try {
            result = await onSubmitReview(reviewData);
        } finally {
            setSubmitting(false);
        }

        if (!result?.success) {
            // Keep what the user entered so they can retry.
            toast.error(result?.message || "Could not submit your review. Please try again.");
            return;
        }

        toast.success("Review submitted successfully!");
        setRating(0);
        setHoverRating(0);
        setFeedback('');
    };

    return (
        <div className="max-w-2xl mx-auto p-6 rounded-3xl  transition hover:shadow-2xl">
            <h2 className="text-3xl font-semibold mb-6 text-gray-800 text-center">
                🌟 Rate Your Experience
            </h2>

            {/* Star Rating */}

            <div className="flex items-center justify-center mb-5 gap-3 text-3xl">
                {/* Whole stars only (1-5): the server accepts integers, so the
                    half-star ratings this used to allow were always refused. */}
                {[0, 1, 2, 3, 4].map((i) => {
                    const currentRating = hoverRating !== 0 ? hoverRating : rating;

                    return (
                        <span
                            key={i}
                            className="cursor-pointer transition-transform duration-200 hover:scale-125"
                            onClick={() => setRating(i + 1)}
                            onMouseEnter={() => setHoverRating(i + 1)}
                            onMouseLeave={() => setHoverRating(0)}
                        >
                            {currentRating >= i + 1 ? (
                                <FaStar className="text-yellow-400 drop-shadow-md" />
                            ) : (
                                <FaRegStar className="text-gray-300" />
                            )}
                        </span>

                    );
                })}
            </div>


            {/* Feedback Textarea */}
            <textarea
                className="w-full border border-gray-300 rounded-xl p-4 mb-5 focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none text-gray-700"
                rows="4"
                placeholder="Tell us about your experience..."
                value={review}
                onChange={(e) => setFeedback(e.target.value)}
            />

            {/* Submit Button */}
            <button
                onClick={handleSubmit}
                disabled={submitting}
                className="w-full flex justify-center items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold py-2.5 rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
                <SendHorizonal size={18} />
                {submitting ? "Submitting..." : "Submit Review"}
            </button>

            <ToastContainer position="top-right" autoClose={2000} />
        </div>
    );
};

export default NurseReview;
