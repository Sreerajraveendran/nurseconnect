import React, { useState } from 'react';
import { toast, ToastContainer } from 'react-toastify';
import { Star, SendHorizonal } from 'lucide-react';
import 'react-toastify/dist/ReactToastify.css';
import { FaStar, FaRegStar, FaStarHalfAlt } from 'react-icons/fa';

const NurseReview = ({ nurseId, userId, onSubmitReview }) => {
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [review, setFeedback] = useState('');
    const handleSubmit = () => {
        if (rating === 0) {
            toast.error("Please provide both rating .");
            return;
        }

        const reviewData = {
            userId,
            nurseId,
            rating,
            review,
        };

        if (onSubmitReview) {
            onSubmitReview(reviewData);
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
                {[0, 1, 2, 3, 4].map((i) => {
                    const currentRating = hoverRating !== 0 ? hoverRating : rating;

                    return (
                        <span
                            key={i}
                            className="cursor-pointer transition-transform duration-200 hover:scale-125"
                            onClick={(e) => {
                                const { left, width } = e.currentTarget.getBoundingClientRect();
                                const x = e.clientX - left;
                                const isHalf = x < width / 2;
                                setRating(isHalf ? i + 0.5 : i + 1);
                            }}
                            onMouseMove={(e) => {
                                const { left, width } = e.currentTarget.getBoundingClientRect();
                                const x = e.clientX - left;
                                setHoverRating(x < width / 2 ? i + 0.5 : i + 1);
                            }}
                            onMouseLeave={() => setHoverRating(0)}
                        >
                            {currentRating >= i + 1 ? (
                                <FaStar className="text-yellow-400 drop-shadow-md" />
                            ) : currentRating >= i + 0.5 ? (
                                <FaStarHalfAlt className="text-yellow-400 drop-shadow-md" />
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
                className="w-full flex justify-center items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold py-2.5 rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all"
            >
                <SendHorizonal size={18} />
                Submit Review
            </button>

            <ToastContainer position="top-right" autoClose={2000} />
        </div>
    );
};

export default NurseReview;
