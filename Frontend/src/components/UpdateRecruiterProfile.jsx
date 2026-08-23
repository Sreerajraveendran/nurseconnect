import { BASE_URL } from "../config/env.js";
import React, { useState, useEffect } from 'react';
import { useUserdata } from '../store';
import { toast, ToastContainer } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';
import { X, UploadCloud } from 'lucide-react';

const backdrop = {
    hidden: { opacity: 0 },
    visible: { opacity: 1 },
};

const modal = {
    hidden: { opacity: 0, y: -50, scale: 0.95 },
    visible: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 300 } },
    exit: { opacity: 0, y: -50, scale: 0.95 },
};

const UpdateRecruiterProfile = ({ user, show, onClose }) => {
    const { updateUser } = useUserdata();
    const [isAddressFocused, setIsAddressFocused] = useState(false);

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        number: '',
        password: '',
        location: '',
        address: '',
    });
    const [image, setImage] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [suggestions, setSuggestions] = useState([]);

    useEffect(() => {
        if (user) {
            setFormData({
                name: user.name || '',
                email: user.email || '',
                number: user.number || '',
                password: '',       // blank, user can change password if wanted
                location: user.location || '',
                address: user.address || '',
            });
            setImagePreview(user.image ? `${BASE_URL}${user.image}` : null);
        }
    }, [user]);

    const handleChange = (e) =>
        setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        setImage(file);
        setImagePreview(URL.createObjectURL(file));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Construct update payload, include image only if selected
        const updatePayload = {
            ...formData,
            ...(image && { image }),
        };

        const { success, message } = await updateUser(user._id, updatePayload);

        if (success) {
            toast.success("Profile updated successfully!");
            onClose();
        } else {
            toast.error(message || "Update failed");
        }
    };
    useEffect(() => {
        if (formData.address?.length < 3) {
            setSuggestions([]);
            return;
        }

        const controller = new AbortController();
        const signal = controller.signal;

        // Fetch place suggestions from Nominatim API
        fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
                formData.address
            )}&addressdetails=1&limit=5`,
            { signal }
        )
            .then((res) => res.json())
            .then((data) => {
                setSuggestions(data);
            })
            .catch((e) => {
                if (e.name !== "AbortError") {
                    console.error(e);
                }
            });

        // Cleanup on next query or unmount
        return () => controller.abort();
    }, [formData.address]);
    const handleSelect = (place) => {
        setFormData(prev => ({ ...prev, address: place.display_name }));
        setSuggestions([]);
    };
    return (
        <>
            <ToastContainer />
            <AnimatePresence>
                {show && (
                    <motion.div
                        className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
                        variants={backdrop}
                        initial="hidden"
                        animate="visible"
                        exit="hidden"
                        onClick={onClose}
                    >
                        <motion.div
                            className="bg-white w-full max-w-xl rounded-2xl p-6 relative shadow-lg"
                            variants={modal}
                            initial="hidden"
                            animate="visible"
                            exit="exit"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <button
                                onClick={onClose}
                                className="absolute top-3 right-3 text-gray-500 hover:text-red-500"
                                aria-label="Close modal"
                            >
                                <X size={24} />
                            </button>

                            <h2 className="text-2xl font-semibold text-center text-blue-600 mb-4">
                                Update Profile
                            </h2>

                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <input
                                        name="name"
                                        placeholder="Name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500    "
                                        required
                                    />
                                    <input
                                        name="email"
                                        type="email"
                                        placeholder="Email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500    "
                                        required
                                    />
                                    <input
                                        name="number"
                                        placeholder="Phone Number"
                                        value={formData.number}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500    "
                                    />
                                    <input
                                        name="location"
                                        placeholder="Location"
                                        value={formData.location}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500    "
                                    />
                                </div>

                                <div>
                                    <div className="w-full  mx-auto relative">
                                        <textarea
                                            type="text"
                                            value={formData.address}
                                            placeholder="Address"
                                            onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                                            onFocus={() => setIsAddressFocused(true)}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            required
                                        />


                                        {isAddressFocused && suggestions.length > 0 && (
                                            <ul className="absolute z-10 w-full bg-white border border-gray-300 rounded-lg max-h-60 overflow-auto mt-1">
                                                {suggestions.map((place) => (
                                                    <li
                                                        key={place.place_id}
                                                        onClick={() => handleSelect(place)}
                                                        className="cursor-pointer px-4 py-2 hover:bg-blue-100"
                                                    >
                                                        {place.display_name}
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>

                                </div>


                                <div className="flex items-center gap-6">
                                    <div className="relative group">
                                        <label
                                            htmlFor="imageUpload"
                                            className="flex flex-col items-center justify-center w-24 h-24 border-2 border-dashed border-gray-300 rounded-full cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition relative overflow-hidden"
                                        >
                                            {imagePreview ? (
                                                <img
                                                    src={imagePreview}
                                                    alt="Preview"
                                                    className="w-full h-full object-cover rounded-full"
                                                />
                                            ) : (
                                                <div className="flex flex-col items-center justify-center text-blue-500">
                                                    <UploadCloud className="w-6 h-6" />
                                                    <span className="text-xs">Upload</span>
                                                </div>
                                            )}
                                            <input
                                                id="imageUpload"
                                                type="file"
                                                accept="image/*"
                                                onChange={handleImageChange}
                                                className="absolute inset-0 opacity-0 cursor-pointer"
                                            />
                                        </label>
                                    </div>

                                    <div className="text-sm text-gray-600">
                                        <p className="font-medium">Profile Image</p>
                                        <p className="text-xs text-gray-400">JPG under 5MB</p>
                                    </div>
                                </div>


                                <button
                                    type="submit"
                                    className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 transition"
                                >
                                    Save Changes
                                </button>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
};

export default UpdateRecruiterProfile;
