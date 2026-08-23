import { BASE_URL } from "../config/env.js";
import React, { useEffect, useState } from 'react';
import { useUserdata } from '../store';
import { Ban, EyeIcon, Pencil, Trash2, } from 'lucide-react';
import axios from "axios";
// This will fail because fetchusers is not exported directly

const AdminUsers = () => {
    // Hooks at the top
    const [modalOpen, setModalOpen] = useState(false);
    const [form, setForm] = useState({});
    const [search, setSearch] = useState("");
    const blockuser = useUserdata((state) => state.blockuser);

    const fetchusers = useUserdata((state) => state.fetchusers)
    useEffect(() => {
        fetchusers()
    }, [fetchusers])
    const { allUsers } = useUserdata();



    // Now use filteredUsers
    const filteredUsers = allUsers?.data
        ?.filter((user) => user.role === "user") // Only include hospitals
        ?.filter((user) =>
            user.name.toLowerCase().includes(search.toLowerCase()) ||
            user.email.toLowerCase().includes(search.toLowerCase())
        );
    const handleEdit = (user) => {
        setForm(user);
        setModalOpen(true);
    };
    return (
        <div>


            <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center space-x-3">
                        <span className="text-3xl">🏥</span>
                        <div>
                            <h2 className="text-3xl font-extrabold text-gray-800">Manage Users</h2>
                            <p className="text-sm text-gray-500">View and manage registered Users</p>
                        </div>
                    </div>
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
                {/* Optional: Add search input here if you want filtering */}

                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                        <thead className="bg-blue-50 text-blue-700 text-sm uppercase tracking-wider">
                            <tr>
                                <th className="py-3 px-5 border-b text-left max-md:hidden">Image</th>
                                <th className="py-3 px-5 border-b text-left">Name</th>
                                <th className="py-3 px-5 border-b text-left">Email</th>
                                <th className="py-3 px-5 border-b text-center">View</th>
                                <th className="py-3 px-5 border-b text-center">Block</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredUsers?.length > 0 ? (
                                filteredUsers.map((user) => {
                                    const handleToggleBlock = () => {
                                        blockuser(user._id, !user.block);
                                    };

                                    return (
                                        <tr key={user._id} className="hover:bg-blue-50 transition-colors duration-200">
                                            <td className="py-3 px-5 border-b max-md:hidden">
                                                <img
                                                    src={
                                                        user.image?.startsWith("http")
                                                            ? user.image
                                                            : `${BASE_URL}${user.image.replace(/\\/g, "/")}`
                                                    }
                                                    alt={user.name}
                                                    className="w-12 h-12 rounded-full object-cover border"
                                                />
                                            </td>
                                            <td className="py-3 px-5 border-b">{user.name}</td>
                                            <td className="py-3 px-5 border-b">{user.email}</td>
                                            <td className="py-3 px-5 border-b text-center">
                                                <button
                                                    onClick={() => handleEdit(user)}
                                                    className="text-blue-600 hover:text-blue-800"
                                                    title="View"
                                                >
                                                    <EyeIcon size={18} />
                                                </button>
                                            </td>
                                            <td className="py-3 px-5 border-b text-center">
                                                <button
                                                    onClick={handleToggleBlock}
                                                    className={`inline-flex items-center px-3 py-1 text-sm text-white rounded-lg transition-colors ${user.block ? "bg-gray-500" : "bg-red-500 hover:bg-red-600"
                                                        }`}
                                                    title={user.block ? "Unblock user" : "Block user"}
                                                >
                                                    <Ban size={16} className="mr-1" />
                                                    {user.block ? "Blocked" : "Block"}
                                                </button>
                                            </td>
                                        </tr>
                                    )
                                })
                            ) : (
                                <tr>
                                    <td colSpan="5" className="py-5 text-center text-gray-500">
                                        No User found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>


            {modalOpen && (
                <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50 overflow-auto px-4 py-6">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl p-8 relative">
                        <button
                            type="button"
                            onClick={() => setModalOpen(false)}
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


        </div>
    );
};

export default AdminUsers;
