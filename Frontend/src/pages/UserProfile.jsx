import { BASE_URL } from "../config/env.js";
import React, { useState } from "react";
import UpdateRecruiterProfile from "../components/UpdateRecruiterProfile";
import { useUserdata } from "../store";

const UserProfile = () => {
    const user = useUserdata(state => state.user)
    console.log(user)
    const [showModal, setShowModal] = useState(false);

    return (
        <>
            <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-10 px-4">
                <div className="max-w-4xl mx-auto bg-white rounded-3xl shadow-xl p-8 space-y-8 mt-20">
                    {/* Header Section */}
                    <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
                        {/* Profile Image */}
                        <div className="relative group">
                            {user?.image ? (
                                <img
                                    src={`${BASE_URL}${user.image}`}
                                    alt={user.name}
                                    className="w-32 h-32 rounded-full object-cover border-4 border-indigo-300 shadow-md group-hover:scale-105 transition-transform"
                                />
                            ) : (
                                <div className="w-32 h-32 bg-gray-200 rounded-full flex items-center justify-center text-gray-500 text-xl font-semibold border-2 border-dashed border-gray-400">
                                    N/A
                                </div>
                            )}
                            <div className="absolute bottom-0 right-0 w-5 h-5 bg-green-400 border-2 border-white rounded-full" title="Active" />
                        </div>

                        {/* Name and Role */}
                        <div className="text-center md:text-left space-y-1">
                            <h1 className="text-3xl font-bold text-indigo-800">{user?.name || "Unknown User"}</h1>
                            <p className="text-gray-600 italic">{user?.role || "Registered User"}</p>
                            <p className="text-sm text-gray-500">Joined on {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}</p>
                        </div>
                    </div>

                    {/* Info Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div>
                            <h4 className="text-gray-600 font-semibold mb-1">Email</h4>
                            <p className="text-gray-900">{user?.email || "Not provided"}</p>
                        </div>
                        <div>
                            <h4 className="text-gray-600 font-semibold mb-1">Phone</h4>
                            <p className="text-gray-900">{user?.number || "Not provided"}</p>
                        </div>
                        <div>
                            <h4 className="text-gray-600 font-semibold mb-1">Location</h4>
                            <p className="text-gray-900">{user?.location || "Not specified"}</p>
                        </div>
                        <div>
                            <h4 className="text-gray-600 font-semibold mb-1">Address</h4>
                            <p className="text-gray-900">{user?.address || "N/A"}</p>
                        </div>
                    </div>




                    {/* Actions */}
                    <div className="flex gap-4 mt-6">
                        <div>
                            <button
                                onClick={() => setShowModal(true)}
                                className="bg-blue-600 text-white px-6 py-2 rounded-xl hover:bg-blue-700"
                            >
                                Edit Profile
                            </button>

                            <UpdateRecruiterProfile
                                user={user}
                                show={showModal}
                                onClose={() => setShowModal(false)}
                            />
                        </div>


                    </div>
                </div>

            </div>

        </>
    );
};

export default UserProfile;
