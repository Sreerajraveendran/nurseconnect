import React, { useEffect, useRef, useState } from "react";
import { useNursedata } from "../Zustand/zustanditems";
import { Ban } from 'lucide-react'
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Loadbutton from "../Buttons/Loadbutton";
import VerifyButton from "../Buttons/VerifyButton";
import { BASE_URL } from "../../config";
const AdminNurse = () => {
    const { allNurses, fetchallnurse } = useNursedata();
    const [search, setSearch] = useState("");
    const [selectedNurse, setSelectedNurse] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [certificateToShow, setCertificateToShow] = useState(null); // <-- ADD THIS
    const [scale, setScale] = useState(1);
    const [transformOrigin, setTransformOrigin] = useState('center');
    const [imageError, setImageError] = useState(false);

    const imageRef = useRef(null);
    useEffect(() => {
        if (certificateToShow && imageRef.current && !imageError) {
            const imgContainer = imageRef.current.parentElement; // the div wrapping the image

            const onWheel = (e) => {
                e.preventDefault();

                const img = imageRef.current;
                if (!img) return;

                const rect = img.getBoundingClientRect();
                const offsetX = e.clientX - rect.left;
                const offsetY = e.clientY - rect.top;

                const originX = `${(offsetX / rect.width) * 100}%`;
                const originY = `${(offsetY / rect.height) * 100}%`;

                setTransformOrigin(`${originX} ${originY}`);

                let newScale = scale + (e.deltaY < 0 ? 0.1 : -0.1);
                newScale = Math.min(Math.max(newScale, 1), 4);
                setScale(newScale);
            };

            imgContainer.addEventListener('wheel', onWheel, { passive: false });

            return () => {
                imgContainer.removeEventListener('wheel', onWheel);
            };
        }
    }, [certificateToShow, imageError, scale]);

    useEffect(() => {
        fetchallnurse();
    }, [fetchallnurse]);



    const filteredNurses = allNurses?.filter((nurse) =>
        (nurse.name || "").toLowerCase().includes(search.toLowerCase()) ||
        (nurse.email || "").toLowerCase().includes(search.toLowerCase())
    );
    const handleView = (nurse) => {
        if (!nurse) {
            console.error("Nurse object is undefined!");
            return;
        }
        setSelectedNurse(nurse);
        setIsModalOpen(true);
    };
    const blocknurse = useNursedata((state) => state.blocknurse);
    useEffect(() => {
        if (isModalOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isModalOpen]);

    return (
        <div className="p-6">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                    <span className="text-3xl">🩺</span>
                    <div>
                        <h2 className="text-3xl font-extrabold text-gray-800">Manage Nurses</h2>
                        <p className="text-sm text-gray-500">View, search, and manage registered nurses</p>
                    </div>
                </div>
            </div>

            <div className="relative w-full max-w-md mb-6">
                <input
                    type="text"
                    placeholder="🔍 Search by name or email..."
                    className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none"
                        viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M21 21l-4.35-4.35M16.65 16.65A7.5 7.5 0 1110 2.5a7.5 7.5 0 016.65 14.15z" />
                    </svg>
                </div>
            </div>


            <div className="overflow-x-auto">
                <table className="min-w-full bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                    <thead className="bg-blue-50 text-blue-700 text-sm uppercase tracking-wider">
                        <tr>
                            <th className="py-3 px-5 border-b text-left">Name</th>
                            <th className="py-3 px-5 border-b text-left max-md:hidden">Email</th>
                            <th className="py-3 px-5 border-b text-left  max-md:hidden">Phone</th>
                            <th className="py-3 px-5 border-b text-left  max-md:hidden">Created</th>
                            <th className="py-3 px-5 border-b text-left">View</th>
                            <th className="py-3 px-5 border-b text-center">Verify</th>
                            <th className="py-3 px-5 border-b text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredNurses?.length > 0 ? (
                            filteredNurses.map((nurse) => {
                                const handleToggleBlock = () => {
                                    blocknurse(nurse._id, !nurse.blocked); // use `nurse`, not `filteredNurses`
                                };

                                return (
                                    <tr key={nurse._id} className="hover:bg-blue-50 transition-colors duration-200">
                                        <td className="py-3 px-5 border-b">{nurse.name}</td>
                                        <td className="py-3 px-5 border-b max-md:hidden">{nurse.email}</td>
                                        <td className="py-3 px-5 border-b  max-md:hidden">{nurse.phone}</td>
                                        <td className="py-3 px-5 border-b  max-md:hidden">
                                            {new Date(nurse.createdAt).toLocaleDateString()}
                                        </td>
                                        <td className="py-3 px-5 border-b text-center ">
                                            <Loadbutton

                                                onClick={() => handleView(nurse)}>
                                            </Loadbutton>
                                        </td>
                                        <td className="py-3 px-5 border-b text-center">
                                            <VerifyButton nurseId={nurse._id} initiallyVerified={nurse.verified} />
                                        </td>
                                        <td className="py-3 px-5 border-b text-center">
                                            <button
                                                onClick={handleToggleBlock}
                                                className={`inline-flex items-center px-3 py-1 text-sm text-white rounded-lg transition-colors ${nurse.blocked ? "bg-gray-500" : "bg-red-500 hover:bg-red-600"
                                                    }`}
                                                title={nurse.blocked ? "Unblock Nurse" : "Block Nurse"}
                                            >
                                                <Ban size={16} className="mr-1" />
                                                {nurse.blocked ? "Blocked" : "Block"}
                                            </button>
                                        </td>
                                    </tr>
                                )
                            })
                        ) : (
                            <tr>
                                <td colSpan="5" className="py-5 text-center text-gray-500">
                                    No nurses found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
                {isModalOpen && selectedNurse && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white rounded-lg shadow-lg max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 relative">
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
                            >
                                ✕
                            </button>
                            <h3 className="text-xl font-bold mb-4 text-center">👩‍⚕️ Nurse Details</h3>
                            <div className="space-y-2">
                                {selectedNurse.image && selectedNurse.image !== 'undefined' && (
                                    <img
                                        src={`${BASE_URL}/uploads/${selectedNurse.image}`}
                                        className="w-24 h-24 rounded-lg object-cover border"
                                        alt="Nurse"
                                    />
                                )}

                                <p><strong>Name:</strong> {selectedNurse.name || 'N/A'}</p>
                                <p><strong>Email:</strong> {selectedNurse.email || 'N/A'}</p>
                                <p><strong>Phone:</strong> {selectedNurse.phone || 'N/A'}</p>
                                <p><strong>Address:</strong> {selectedNurse.address || 'N/A'}</p>
                                <p><strong>About:</strong> {selectedNurse.about || 'N/A'}</p>
                                <p><strong>Experience:</strong> {selectedNurse.experience || 'N/A'}</p>
                                <p><strong>Soft Skills:</strong> {Array.isArray(selectedNurse.softskill) && selectedNurse.softskill.length > 0 ? selectedNurse.softskill.join(', ') : 'N/A'}</p>

                                <hr />
                                <h3 className="font-semibold mt-4">Certificates & Marks:</h3>

                                <p><strong>HS School:</strong> {selectedNurse.HSschool || 'N/A'}</p>
                                <p><strong>HS Mark:</strong> {selectedNurse.HSmark || 'N/A'}</p>
                                <p><strong>Nursing College:</strong> {selectedNurse.Nursingcollege || 'N/A'}</p>
                                <p><strong>Nursing Mark:</strong> {selectedNurse.Nursingmark || 'N/A'}</p>
                                <p><strong>SSLC School:</strong> {selectedNurse.SSLCschool || 'N/A'}</p>
                                <p><strong>SSLC Mark:</strong> {selectedNurse.SSLCmark || 'N/A'}</p>

                                {[
                                    { label: 'SSLC Certificate', key: 'SSLCcertificate' },
                                    { label: 'Nursing Certificate', key: 'Nursingcertificate' },
                                    { label: 'HS Certificate', key: 'HScertificate' },
                                    { label: 'Experience Certificate', key: 'experienceCertificate' },
                                ].map(({ label, key }) => (
                                    selectedNurse[key] && (
                                        <p key={key}>
                                            <strong>{label}:</strong>
                                            <button
                                                onClick={() => setCertificateToShow(selectedNurse[key])}
                                                className="ml-2 text-blue-600 hover:underline"
                                            >
                                                View
                                            </button>
                                        </p>
                                    )
                                ))}

                                <p><strong>Created At:</strong> {selectedNurse.createdAt ? new Date(selectedNurse.createdAt).toLocaleString() : 'N/A'}</p>
                            </div>
                        </div>
                    </div>
                )}

                {certificateToShow && certificateToShow !== 'undefined' && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="relative bg-white rounded-lg shadow-lg max-w-3xl p-4">
                            <button
                                onClick={() => {
                                    setScale(1);
                                    setTransformOrigin('center');
                                    setCertificateToShow(null);
                                    setImageError(false); // reset fallback
                                }}
                                className="absolute top-2 right-2 text-gray-600 hover:text-white text-xl"
                                aria-label="Close Image"
                            >
                                ✕
                            </button>

                            <div
                                className="overflow-hidden border rounded-lg"
                                style={{ width: '24rem', height: '24rem' }}
                            >
                                {!imageError ? (
                                    <img
                                        ref={imageRef}
                                        src={`${BASE_URL}/uploads/${certificateToShow}`}
                                        alt="Certificate"
                                        onError={() => setImageError(true)}
                                        className="transition-transform duration-100 ease-in-out object-fill w-full h-full"
                                        style={{
                                            transform: `scale(${scale})`,
                                            transformOrigin: transformOrigin
                                        }}
                                    />
                                ) : (
                                    <iframe
                                        src={`${BASE_URL}/uploads/${certificateToShow}`}
                                        title="Certificate PDF"
                                        className="w-full h-full"
                                    />
                                )}
                            </div>
                        </div>
                    </div>
                )}


            </div>
        </div>
    );
};

export default AdminNurse;
