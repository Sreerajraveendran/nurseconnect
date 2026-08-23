import { BASE_URL } from "../config/env.js";
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePhoneValidation, useUserdata } from "../store";
import { X, UploadCloud, Eye, EyeOff, Plus, Pencil, Trash2, Ban } from "lucide-react";
import { toast, ToastContainer } from 'react-toastify';
import { useEffect } from 'react';
const AdminHospital = () => {

    const { validatePhone, phoneStatus, loading, error } = usePhoneValidation();
    const fetchusers = useUserdata((state) => state.fetchusers)
    useEffect(() => {
        fetchusers()
    }, [fetchusers])
    const { allUsers } = useUserdata();
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        number: "+91",
        password: "",
        confirmPassword: '',
        image: '',
        address: '',
        location: '',
        role: 'hospital'
    });
    useEffect(() => {
        if (formData.number.trim().length > 3) {
            validatePhone(formData.number);
        }
    }, [formData.number]);

    const [image, setImage] = useState(null);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [suggestions, setSuggestions] = useState([]);
    const [search, setSearch] = useState("");
    const [profileOpen, setProfileOpen] = useState(false);
    const [form, setForm] = useState({});

    const createUser = useUserdata((state) => state.CreateUser);
    const blockuser = useUserdata((state) => state.blockuser);

    const handleChange = (e) => {
        setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };
    const handleImageChange = (e) => {
        const file = e.target.files[0];
        setImage(file);
    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        const { name, number, email, password, confirmPassword, address, location, role } = formData;

        // Check all required fields at once
        if (!name || !number || !email || !password || !confirmPassword || !address || !location) {
            toast.error("Please fill all fields");
            return;
        }

        if (password !== confirmPassword) {
            alert('Passwords do not match!');
            return;
        }

        if (!phoneStatus?.valid) {
            alert("Please enter a valid phone number.");
            return;
        }

        if (!image) {
            toast.error("Please upload a company logo.");
            return;
        }

        const { success, message } = await createUser({ name, number, email, password, image, address, location, role });

        if (success) {
            toast("Account created successfully", { autoClose: 2000 });
            setTimeout(() => {
                setModalOpen(false)
            }, 2000);
        } else {
            toast.error(message || "Signup failed");
        }
    }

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
    const [modalOpen, setModalOpen] = useState(false);
    const filteredUsers = allUsers?.data
        ?.filter((user) => user.role === "hospital") // Only include hospitals
        ?.filter((user) =>
            user.name.toLowerCase().includes(search.toLowerCase()) ||
            user.email.toLowerCase().includes(search.toLowerCase())
        );
    const handleEdit = (hospital) => {
        setForm(hospital);
        setProfileOpen(true);
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-semibold">Hospital Management</h2>
                <button
                    onClick={() => setModalOpen(true)}
                    className="bg-blue-600 text-white p-2 rounded-full hover:bg-blue-700"
                >
                    <Plus className="w-5 h-5" />
                </button>
            </div>
            <div className="relative w-full max-w-md mb-6">
                <input
                    type="text"
                    placeholder="Search by name or email..."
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
            <div className="overflow-x-auto mt-6">
                <table className="min-w-full bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                    <thead className="bg-blue-50 text-blue-700 text-sm uppercase tracking-wider">
                        <tr>
                            <th className="py-3 px-5 border-b text-left">Hospital Name</th>
                            <th className="py-3 px-5 border-b text-left">Location</th>
                            <th className="py-3 px-5 border-b text-left">Contact</th>
                            <th className="py-3 px-5 border-b text-center">Edit</th>
                            <th className="py-3 px-5 border-b text-center">Delete</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredUsers?.length > 0 ? (
                            filteredUsers.map((hospital) => {
                                const handleToggleBlock = () => {
                                    blockuser(hospital._id, !hospital.block)
                                }


                                return (
                                    <tr key={hospital._id} className="hover:bg-blue-50 transition-colors duration-200">
                                        <td className="py-3 px-5 border-b">{hospital.name}</td>
                                        <td className="py-3 px-5 border-b">{hospital.location}</td>
                                        <td className="py-3 px-5 border-b">{hospital.number}</td>
                                        <td className="py-3 px-5 border-b text-center">
                                            <button className="text-blue-600 hover:text-blue-800" title="Edit">
                                                <Eye onClick={() => handleEdit(hospital)} size={18} />
                                            </button>
                                        </td>
                                        <td className="py-3 px-5 border-b text-center">
                                            <button
                                                onClick={handleToggleBlock}
                                                className={`inline-flex items-center px-3 py-1 text-sm text-white rounded-lg transition-colors ${hospital.block ? "bg-gray-500" : "bg-red-500 hover:bg-red-600"
                                                    }`}
                                                title={hospital.block ? "Unblock user" : "Block user"}
                                            >
                                                <Ban size={16} className="mr-1" />
                                                {hospital.block ? "Blocked" : "Block"}
                                            </button>
                                        </td>
                                    </tr>
                                )
                            })
                        ) : (
                            <tr>
                                <td colSpan="5" className="py-5 text-center text-gray-500">
                                    No Hospitals found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>


            {/* Modal */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 bg-black bg-opacity-40 backdrop-blur-sm flex justify-center items-center">
                    <div className="w-full max-w-xl bg-white p-6 sm:p-8 rounded-2xl shadow-2xl animate-fade-in-up relative">
                        <h2 className="text-2xl font-semibold text-center text-gray-800 mb-6">Hospital Registration</h2>

                        <button
                            onClick={() => setModalOpen(false)}
                            className="absolute top-3 right-3 text-gray-700 hover:text-gray-900"
                        >
                            <X size={22} />
                        </button>

                        {/* form goes here */}

                        <form onSubmit={handleSubmit} className="space-y-5">
                            {/* Name */}
                            <input
                                type="text"
                                name="name"
                                placeholder="Hospital Name"
                                value={formData.name}
                                onChange={handleChange}
                                className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                required
                            />

                            {/* Email */}
                            <input
                                type="email"
                                name="email"
                                placeholder="Email"
                                value={formData.email}
                                onChange={handleChange}
                                className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                required
                            />

                            {/* Contact Number */}
                            <div>
                                <input
                                    type="tel"
                                    name="number"
                                    value={formData.number}
                                    onChange={handleChange}
                                    placeholder="Contact Number"
                                    className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    required
                                />
                                {loading && <p className="text-sm text-gray-500 mt-1">Checking phone number...</p>}
                                {error && <p className="text-sm text-red-600 mt-1">{error}</p>}
                                {phoneStatus && (
                                    <p className={`text-sm mt-1 ${phoneStatus.valid ? "text-green-600" : "text-red-600"}`}>
                                        {phoneStatus.valid ? "Phone number is valid" : "Phone number is invalid"}
                                    </p>
                                )}
                            </div>

                            {/* Address */}
                            <div>
                                <div className="w-full  mx-auto relative">
                                    <textarea
                                        type="text"
                                        value={formData.address}
                                        placeholder="Hospital Address"
                                        onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}

                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        required
                                    />

                                    {suggestions && suggestions.length > 0 && (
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
                            {/* Location autocomplete */}
                            <div className="relative">
                                <input
                                    type="text"
                                    name='location'
                                    value={formData.location}
                                    placeholder="Search City"
                                    onChange={handleChange}
                                    className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    required
                                />
                            </div>

                            {/* Password Fields */}
                            <div className="grid sm:grid-cols-2 gap-4">
                                <div className="relative">
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        name="password"
                                        placeholder="Password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                    <div
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 cursor-pointer"
                                    >
                                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </div>
                                </div>

                                <div className="relative">
                                    <input
                                        type={showConfirmPassword ? "text" : "password"}
                                        name="confirmPassword"
                                        placeholder="Confirm Password"
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                    <div
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 cursor-pointer"
                                    >
                                        {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </div>
                                </div>
                            </div>

                            {/* Image Upload */}
                            <label htmlFor="image" className="cursor-pointer flex flex-col items-center justify-center border rounded-lg p-4 hover:bg-gray-50 transition">
                                {image ? (
                                    <img src={URL.createObjectURL(image)} alt="Logo" className="w-16 h-16 rounded-full object-cover" />
                                ) : (
                                    <>
                                        <UploadCloud className="w-8 h-8 text-gray-500" />
                                        <span className="text-sm text-gray-600 mt-1">Upload Hospital Logo</span>
                                    </>
                                )}
                                <input type="file" id="image" accept="image/*" onChange={handleImageChange} hidden />
                            </label>

                            {/* Submit */}
                            <button
                                type="submit"
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg shadow-sm transition"
                            >
                                Register
                            </button>
                        </form>
                    </div>
                </div>
            )}
            {profileOpen && (
                <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50 overflow-auto px-4 py-6">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl p-8 relative">
                        <button
                            type="button"
                            onClick={() => setProfileOpen(false)}
                            className="absolute top-4 right-4 text-gray-500 hover:text-gray-800 text-2xl"
                            aria-label="Close"
                        >
                            ✕
                        </button>

                        <div className="flex flex-col md:flex-row gap-8">
                            {/* Left Side */}
                            <div className="flex-shrink-0 md:w-1/3 flex flex-col items-center text-center">
                                {form.image ? (
                                    <img
                                        src={`${BASE_URL}${form.image}`}
                                        alt="Profile"
                                        className="w-32 h-32 rounded-full object-cover border-4 border-blue-500 shadow"
                                    />
                                ) : (
                                    <div className="w-32 h-32 rounded-full bg-gray-200 flex items-center justify-center text-gray-500">
                                        No Image
                                    </div>
                                )}
                                <h2 className="mt-4 text-xl font-bold text-gray-800">{form.name || 'N/A'}</h2>
                                <p className="text-sm text-gray-500">{form.role || 'N/A'}</p>
                            </div>

                            {/* Right Side */}
                            <div className="flex-1">
                                <h3 className="text-lg font-semibold text-blue-600 mb-4">User Information</h3>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className='flex'>
                                        <label className="text-gray-500 text-sm ">User Name:</label>
                                        <p className=" font-medium text-gray-800  px-3 ">{form.name}</p>
                                    </div>
                                    <div className='flex'>
                                        <label className="text-gray-500 text-sm ">Email:</label>
                                        <p className=" font-medium text-gray-800  px-3 pb-1  ">{form.email}</p>
                                    </div>
                                    <div className='flex'>
                                        <label className="text-gray-500 text-sm ">Number:</label>
                                        <p className=" font-medium text-gray-800  px-3 pb-1  ">{form.number}</p>
                                    </div>
                                    <div className='flex'>
                                        <label className="text-gray-500 text-sm ">City:</label>
                                        <p className=" font-medium text-gray-800  px-3 pb-1  ">{form.location}</p>
                                    </div>
                                    <div className='flex'>
                                        <label className="text-gray-500 text-sm ">Address:</label>
                                        <p className=" font-medium text-gray-800  px-3 pb-1  ">{form.address}</p>
                                    </div>
                                    {/* Add more fields here as needed */}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <ToastContainer />
        </div>
    );
};

export default AdminHospital;
