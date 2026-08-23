import React, { useState } from "react";
import { BASE_URL } from "../config/env.js";
export default function ComplaintImages({ images }) {
    const [popupImage, setPopupImage] = useState(null);

    const openImage = (imgUrl) => {
        setPopupImage(imgUrl);
    };

    const closePopup = () => {
        setPopupImage(null);
    };

    return (
        <>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-4">
                {images.map((img, i) => (
                    <div
                        key={i}
                        className="w-full aspect-square overflow-hidden rounded shadow border cursor-pointer"
                        onClick={() => openImage(`${BASE_URL}/${img}`)}
                    >
                        <img
                            src={`${BASE_URL}/${img}`}
                            alt={`complaint-img-${i}`}
                            className="w-full h-full object-cover"
                        />
                    </div>
                ))}
            </div>

            {/* Full Image Modal */}
            {popupImage && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70"
                    onClick={closePopup}
                >
                    <div
                        className="relative max-w-4xl w-full mx-4"
                        onClick={(e) => e.stopPropagation()} // Prevent closing when clicking on image
                    >
                        <button
                            onClick={closePopup}
                            className="absolute top-2 right-2 text-white text-xl bg-black bg-opacity-50 rounded-full p-1 hover:bg-opacity-80"
                        >
                            ✕
                        </button>
                        <img
                            src={popupImage}
                            alt="Full"
                            className="w-full max-h-[80vh] object-contain rounded"
                        />
                    </div>
                </div>
            )}
        </>
    );
}
