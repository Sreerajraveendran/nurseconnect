import React, { useRef, useState } from 'react';
import { useComplaint, useNursedata } from '../Zustand/zustanditems';

const Complaints = () => {
    const [complaintText, setComplaintText] = useState("");
    const [selectedImages, setSelectedImages] = useState([]);
    const fileInputRef = useRef(null);
    const { createComplaint } = useComplaint();
    const nurse = useNursedata(state => state.Nurse)
    console.log("nurseId:", nurse?._id);

    const handleSubmit = async (event) => {
        event.preventDefault(); // prevent form reload
        const nurseId = nurse?._id;
        console.log("Submitting complaint with nurseId:", nurseId);
        console.log("Complaint text:", complaintText);

        const result = await createComplaint({
            nurseId: nurseId,
            complaint: complaintText,
            images: selectedImages,
        });
        if (!nurseId) {
            return { success: false, message: "Please fill all required fields" };
        }

        if (result.success) {
            alert("Complaint submitted!");
            setComplaintText("");
            setSelectedImages([]);
        } else {
            alert(result.message);
        }
    };

    const handleFileClick = () => {
        fileInputRef.current.click();
    };
    const handleFileChange = (e) => {
        setSelectedImages(Array.from(e.target.files));
    };

    return (
        <>
            <h2 className="text-xl font-bold mb-4">Complaints</h2>
            <div className="h-96 flex items-center  justify-center bg-gray-100 px-4">

                <form onSubmit={handleSubmit} className="w-full max-w-2xl mx-auto">
                    <div className="w-full mb-4 border border-gray-200 rounded-lg bg-gray-50 dark:bg-gray-700 dark:border-gray-600">
                        <div className="px-4 py-2 bg-white rounded-t-lg dark:bg-gray-800">
                            <label htmlFor="comment" className="sr-only">Your comment</label>
                            <textarea
                                value={complaintText}
                                onChange={(e) => setComplaintText(e.target.value)}
                                id="comment"
                                rows="4"
                                className="w-full px-0 text-sm text-gray-900 bg-white border-0 dark:bg-gray-800 focus:ring-0 dark:text-white dark:placeholder-gray-400"
                                placeholder="Write a complaint..."
                                required
                            ></textarea>
                        </div>
                        <div className="flex items-center justify-between px-3 py-2 border-t dark:border-gray-600 border-gray-200">
                            <button
                                type="submit"
                                className="inline-flex items-center py-2.5 px-4 text-xs font-medium text-center text-white bg-blue-700 rounded-lg focus:ring-4 focus:ring-blue-200 dark:focus:ring-blue-900 hover:bg-blue-800"
                            >
                                send Complaints
                            </button>
                            <div className="flex space-x-1">
                                {/* Attach file */}
                                <button
                                    type="button"
                                    className="p-2 text-gray-500 rounded-sm hover:text-gray-900 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-white dark:hover:bg-gray-600"
                                >
                                    <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 12 20">
                                        <path stroke="currentColor" strokeLinejoin="round" strokeWidth="2" d="M1 6v8a5 5 0 1 0 10 0V4.5a3.5 3.5 0 1 0-7 0V13a2 2 0 0 0 4 0V6" />
                                    </svg>
                                    <span className="sr-only">Attach file</span>
                                </button>

                                {/* Set location */}
                                <button
                                    type="button"
                                    className="p-2 text-gray-500 rounded-sm hover:text-gray-900 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-white dark:hover:bg-gray-600"
                                >
                                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 16 20">
                                        <path d="M8 0a7.992 7.992 0 0 0-6.583 12.535 1 1 0 0 0 .12.183l.12.146c.112.145.227.285.326.4l5.245 6.374a1 1 0 0 0 1.545-.003l5.092-6.205c.206-.222.4-.455.578-.7l.127-.155a.934.934 0 0 0 .122-.192A8.001 8.001 0 0 0 8 0Zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z" />
                                    </svg>
                                    <span className="sr-only">Set location</span>
                                </button>

                                {/* Upload image */}
                                <button
                                    type="button"
                                    onClick={handleFileClick}

                                    className="p-2 text-gray-500 rounded-sm hover:text-gray-900 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-white dark:hover:bg-gray-600"
                                >
                                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 18">
                                        <path d="M18 0H2a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V2a2 2 0 0 0-2-2Zm-5.5 4a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm4.376 10.481A1 1 0 0 1 16 15H4a1 1 0 0 1-.895-1.447l3.5-7A1 1 0 0 1 7.468 6a.965.965 0 0 1 .9.5l2.775 4.757 1.546-1.887a1 1 0 0 1 1.618.1l2.541 4a1 1 0 0 1 .028 1.011Z" />
                                    </svg>
                                    <span className="sr-only">Upload image</span>
                                </button>
                                <input
                                    type="file"
                                    multiple
                                    accept="image/*"
                                    ref={fileInputRef}
                                    onChange={handleFileChange}
                                    style={{ display: "none" }}
                                />
                            </div>
                        </div>
                    </div>
                    {selectedImages.length > 0 && (
                        <div className="grid grid-cols-3 gap-2 mt-2">
                            {selectedImages.map((img, idx) => (
                                <img
                                    key={idx}
                                    src={URL.createObjectURL(img)}
                                    alt={`preview-${idx}`}
                                    className="w-full h-24 object-cover rounded"
                                />
                            ))}
                        </div>
                    )}
                </form>
            </div>
        </>
    );
};

export default Complaints;
