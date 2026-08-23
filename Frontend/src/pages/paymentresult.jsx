// PaymentSuccess.jsx
import { CheckCircle } from "lucide-react";
import { XCircle } from "lucide-react";
import NurseReview from "../components/NurseReview";
import { useLocation } from "react-router-dom";
import { useReview, useUserdata } from "../Zustand/zustanditems";

export const PaymentSuccess = () => {
    const location = useLocation()
    const { nurse } = location.state || {}
    const user = useUserdata(state => state.user)
    console.log(user)
    const createReview = useReview(state => state.createReview)

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-green-100 via-white to-green-200 p-4 text-center">
            {/* Success Icon */}
            <div className="animate-bounce mb-4">
                <CheckCircle className="text-green-600 w-20 h-20" />
            </div>

            {/* Heading */}
            <h1 className="text-4xl font-bold text-green-700 mb-2">
                Payment Successful!
            </h1>

            {/* Subtext */}
            <p className="text-gray-700 mb-6 text-lg">
                🎉  Your transaction has been completed.
            </p>

            {/* Button */}
            <a
                href="/dashboard"
                className="bg-green-600 text-white px-6 py-3 rounded-full hover:bg-green-700 transition duration-300 shadow-lg"
            >
                Go to Dashboard
            </a>
            <NurseReview nurseId={nurse._id} userId={user._id} onSubmitReview={(data) => createReview(data)} />
        </div>
    );
};


// PaymentFailure.jsx
export const PaymentFailure = () => {
    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-red-100 via-white to-red-200 p-4 text-center">
            {/* Success Icon */}
            <div className="animate-bounce mb-4">
                <XCircle className="text-red-600 w-20 h-20" />
            </div>

            {/* Heading */}
            <h1 className="text-4xl font-bold text-red-700 mb-2">
                Payment Failed!
            </h1>

            {/* Subtext */}
            <p className="text-gray-700 mb-6 text-lg">
                Your transaction failed.
            </p>

            {/* Button */}
            <a
                href="/dashboard"
                className="bg-red-600 text-white px-6 py-3 rounded-full hover:bg-red-700 transition duration-300 shadow-lg"
            >
                Go to Dashboard
            </a>
        </div>
    );
};