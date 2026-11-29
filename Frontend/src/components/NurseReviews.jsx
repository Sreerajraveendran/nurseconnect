import { BASE_URL } from "../config/env.js";
import { useState } from "react";
import { assets } from "../assets/assets";
import moment from "moment";

const NurseReviews = ({ allreviews, nurse }) => {
    const [showModal, setShowModal] = useState(false);
    // BASE_URL now comes from src/config/env.js
    // The review store holds a plain array. This read `allreviews.total` (the
    // response's old key), which an array never has - so every profile
    // showed "Based on 0 reviews".
    const list = Array.isArray(allreviews) ? allreviews : allreviews?.total ?? [];
    const nurseReviews = list.filter(rev => rev?.nurse?._id === nurse?._id);

    const averageRating =
        nurseReviews.length > 0
            ? (nurseReviews.reduce((acc, rev) => acc + rev.rating, 0) / nurseReviews.length).toFixed(1)
            : 0;

    return (
        <div>
            {/* Average Rating */}
            <div className="mb-4 mt-6">
                <h3 className="text-lg font-semibold text-gray-800">
                    Average Rating: <span className="text-yellow-500">{averageRating} ★</span>
                </h3>
                <p className="text-sm text-gray-500">Based on {nurseReviews.length} reviews</p>
            </div>

            {/* First 2-3 Reviews Preview */}
            {nurseReviews.slice(0, 2).map((rev) => (
                <div
                    key={rev._id}
                    className="bg-white shadow-md rounded-xl p-4 mb-4 border border-gray-100 hover:shadow-lg transition duration-300"
                >
                    <div className="flex items-center mb-2 gap-2">
                        {
                            rev?.user?.image ? (
                                <img
                                    className="w-8 border rounded-full object-contain cursor-pointer"
                                    src={`${BASE_URL}${rev?.user.image}`}
                                    alt="User"
                                />) : (
                                <div className="w-10 h-10 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-semibold text-sm mr-3">
                                    {rev?.user?.name?.[0]?.toUpperCase()}
                                </div>
                            )
                        }


                        <p className="font-semibold text-gray-800">From: {rev?.user?.name}</p>
                    </div>
                    <p className="text-gray-400 mb-1 text-sm" >{moment(rev?.createdAt).format('DD/MM/YYYY') || "date not found"}</p>

                    <p className="text-gray-700 mb-2">{rev.review || "No written feedback."}</p>

                    <div className="flex items-center gap-1 text-yellow-500 text-sm">
                        {Array.from({ length: 5 }, (_, i) => (
                            <svg
                                key={i}
                                xmlns="http://www.w3.org/2000/svg"
                                className={`h-4 w-4 ${i < Math.round(rev.rating) ? "fill-yellow-500" : "fill-gray-300"}`}
                                viewBox="0 0 20 20"
                                fill="currentColor"
                            >
                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.2 3.69a1 1 0 00.95.69h3.905c.969 0 1.371 1.24.588 1.81l-3.158 2.294a1 1 0 00-.364 1.118l1.2 3.69c.3.921-.755 1.688-1.54 1.118l-3.159-2.293a1 1 0 00-1.175 0l-3.159 2.293c-.784.57-1.838-.197-1.539-1.118l1.2-3.69a1 1 0 00-.364-1.118L2.316 9.117c-.783-.57-.38-1.81.588-1.81h3.905a1 1 0 00.95-.69l1.2-3.69z" />
                            </svg>
                        ))}
                        <span className="ml-2 text-gray-600">({rev.rating})</span>
                    </div>
                </div>
            ))}

            {/* View All Reviews Button */}
            {nurseReviews.length > 2 && (
                <button
                    onClick={() => setShowModal(true)}
                    className="text-blue-600 font-semibold hover:underline mt-2"
                >
                    View All Reviews
                </button>
            )}

            {/* Modal for All Reviews */}
            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50">
                    <div className="bg-white p-6 rounded-xl max-w-lg w-full relative overflow-y-auto max-h-[80vh] shadow-2xl">
                        <button
                            onClick={() => setShowModal(false)}
                            className="absolute top-3 right-3 text-gray-500 hover:text-black text-lg font-bold"
                        >
                            ✕
                        </button>
                        <h3 className="text-xl font-semibold mb-4 text-center text-gray-800">All Reviews</h3>
                        {nurseReviews.map(rev => (
                            <div
                                key={rev._id}
                                className="bg-gray-50 p-4 mb-3 rounded-md border border-gray-200"
                            >
                                <p className="font-semibold text-gray-800 mb-1">{rev.user?.name}</p>
                                <p className="text-gray-400 mb-1 text-sm" >{moment(rev?.createdAt).format('DD/MM/YYYY') || "date not found"}</p>
                                <p className="text-gray-600 mb-2">{rev.review || "No review text."}</p>
                                <p className="text-yellow-500 text-sm">Rating: {rev.rating} ★</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default NurseReviews;
