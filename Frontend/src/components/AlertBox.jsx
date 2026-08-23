// components/AlertBox.jsx
import React from "react";
import { useNavigate } from "react-router-dom";

const AlertBox = () => {
    const navigate = useNavigate();

    return (
        <div className=" flex justify-center  lg:mx-96 sm:mx-48 p-6 bg-white shadow-xl rounded-lg border-l-4 border-red-500 animate-slide-up hover:shadow-lg">
            <div className="flex items-start space-x-7">
                <div className="bg-red-100 p-3 rounded-full">
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-8 w-8 text-red-500"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M18.364 5.636a9 9 0 11-12.728 12.728A9 9 0 0118.364 5.636z"
                        />
                    </svg>
                </div>
                <div className="flex-1">
                    <h2 className="text-2xl font-semibold text-gray-800">Profile Incomplete</h2>
                    <p className="mt-2 text-sm text-gray-600">
                        Your profile is incomplete. Please fill in the details to start applying for jobs.
                    </p>

                </div>
                <button
                    onClick={() => navigate("/Nurse-Register")}
                    className="mt-1  mb-5 sm:inline-block  px-5 py-3 text-base font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-all duration-200 ease-in-out"
                >
                    Complete Profile  →
                </button>
            </div>
        </div>
    );
};

export default AlertBox;
