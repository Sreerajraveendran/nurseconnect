import React, { useEffect } from "react";
import { useNursedata, useReview } from "../Zustand/zustanditems";
import Navbar from "../components/Navbar";
import { assets } from "../assets/assets";
import { useNavigate } from "react-router-dom";
import NurseReview from "../components/NurseReview";
import NurseReviews from "../components/NurseReviews";
import { BASE_URL } from "../../config";
const NurseProfile = () => {
    const nurse = useNursedata(state => state.Nurse)
    const navigate = useNavigate()
    const { fetchallReviews, allreviews } = useReview()
    useEffect(() => {
        fetchallReviews()
    }, [fetchallReviews])
    return (
        <div className="max-w-5xl mx-auto p-6 bg-gray-50 min-h-screen">

            <div className="fixed  bg-white top-0 left-0 right-0 z-50">
                <Navbar />
            </div>
            <div className="max-w-5xl mx-auto p-6 bg-gray-50 min-h-screen">

                {/* Profile Header */}
                <div className="bg-white shadow-lg rounded-2xl p-6 flex items-center gap-6 mb-6 hover:shadow-xl transition-shadow duration-300 relative mt-14">
                    {/* Edit icon at top-right */}
                    <img
                        src={assets.edit}
                        onClick={() => navigate("/Nurse-Register")}
                        alt="Edit"
                        className="absolute top-4 right-4 bg-white w-10 h-10 rounded-full p-1 shadow-md cursor-pointer hover:scale-105 transition-transform"
                    />

                    <div className="relative ">
                        <img
                            src={nurse.image ? `${BASE_URL}/uploads/${nurse.image}` : "/default-avatar.png"}
                            alt="Profile"
                            className="w-24 h-24 rounded-full object-cover border-4 border-blue-500 shadow-sm"
                        />
                    </div>

                    <div className="flex-1">
                        <h2 className="text-2xl font-semibold text-gray-900">{nurse.name || "Name not provided"}</h2>
                        <div className="mt-1 space-y-1 text-sm text-gray-700">
                            <p><span className="font-medium text-gray-800">Email:</span> {nurse.email || "N/A"}</p>
                            <p><span className="font-medium text-gray-800">Phone:</span> {nurse.phone || "N/A"}</p>
                            <p><span className="font-medium text-gray-800">Address:</span> {nurse.address || "N/A"}</p>
                        </div>
                    </div>
                </div>



                {/* Education Section */}
                <div className="bg-white shadow-md rounded-xl p-6 mb-6">
                    <h3 className="text-xl font-semibold text-blue-600 mb-4">Educational Background</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-gray-700">
                        <div>
                            <p><span className="font-semibold">SSLC School:</span> {nurse.SSLCschool}</p>
                            <p><span className="font-semibold">SSLC Mark:</span> {nurse.SSLCmark}</p>
                        </div>
                        <div>
                            <p><span className="font-semibold">Higher Secondary School:</span> {nurse.HSschool}</p>
                            <p><span className="font-semibold">HS Mark:</span> {nurse.HSmark}</p>
                        </div>
                        <div>
                            <p><span className="font-semibold">Nursing College:</span> {nurse.Nursingcollege}</p>
                            <p><span className="font-semibold">Nursing Mark:</span> {nurse.Nursingmark}</p>
                        </div>
                    </div>
                </div>

                {/* About and Experience */}
                <div className="bg-white shadow-md rounded-xl p-6 mb-6 overflow-hidden ">
                    <h3 className="text-xl font-semibold text-blue-600 mb-4">About & Experience</h3>
                    <p className="text-gray-700 mb-3"><span className="font-semibold">About:</span> {nurse.about}</p>
                    <p className="text-gray-700"><span className="font-semibold">Experience:</span> {nurse.experience}</p>
                </div>

                {/* Soft Skills */}
                <div className="bg-white shadow-md rounded-xl p-6">
                    <h3 className="text-xl font-semibold text-blue-600 mb-4">Soft Skills</h3>
                    <ul className="list-disc list-inside space-y-1 text-gray-700">
                        {nurse.softskill && nurse.softskill.length > 0 ? (
                            nurse.softskill.map((skill, idx) => (
                                <li key={idx}>{skill}</li>
                            ))
                        ) : (
                            <p>No soft skills listed.</p>
                        )}
                    </ul>
                </div>
                <NurseReviews allreviews={allreviews} nurse={nurse} />

            </div>


        </div>
    );
};

export default NurseProfile;
