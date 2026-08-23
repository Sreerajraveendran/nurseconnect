import SafeHtml from "../components/SafeHtml.jsx";
import React, { useEffect, useState } from 'react';
import { usejobdetails } from '../store';
import { Pencil, Trash2, Plus, LucideEye, EyeIcon, Ban } from 'lucide-react';

const AdminJobs = () => {
    const { jobs, fetchjobs } = usejobdetails();
    const [modalOpen, setModalOpen] = useState(false);
    const [search, setSearch] = useState("");

    const [form, setForm] = useState({
        _id: null,
        title: '',
        category: '',
        location: '',
        salary: '',
        level: '',
        preferences: '',
        startingTime: '',
        endingTime: '',
        date: '',
        description: '',
    });

    useEffect(() => {
        fetchjobs();
    }, [fetchjobs]);

    const handleEdit = (job) => {
        setForm({ ...job });
        setModalOpen(true);
    };

    const filteredjobs = jobs?.filter((job) =>
        job?.category.toLowerCase().includes(search.toLowerCase()) ||
        job?.user?.name.toLowerCase().includes(search.toLowerCase())
    );
    const blockjob = usejobdetails((state) => state.blockjob)
    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-semibold">Manage Jobs</h2>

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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredjobs?.length > 0 ? (
                    filteredjobs.map((job) => {
                        const handleToggleBlock = () => {
                            blockjob(job._id, !job.blocked);
                        };

                        return (



                            <div key={job._id} className="bg-white p-4 rounded-lg shadow border">
                                <h3 className="text-xl font-bold mb-1">{job.title}</h3>
                                <p className="text-sm text-gray-600 mb-1">{job.category}</p>
                                <p className="text-sm text-gray-500 mb-1">{job.location}</p>
                                <p className="text-sm text-gray-500 mb-1">Salary: ₹{job.salary}</p>
                                <p className="text-sm text-gray-500 mb-1">Experience: {job.level}</p>
                                <p className="text-sm text-gray-500 mb-1">
                                    Hospital: <span className="font-medium">{job.user?.name || "N/A"}</span>
                                </p>
                                <div className="flex justify-end gap-3 mt-4">
                                    <button
                                        onClick={() => handleEdit(job)}
                                        className="flex items-center gap-1 px-3 py-1.5 bg-blue-100 text-blue-700 hover:bg-blue-200 rounded-md transition duration-200 text-sm font-medium shadow-sm"
                                    >
                                        <EyeIcon size={18} className="text-blue-600" />
                                        View
                                    </button>

                                    <button
                                        onClick={handleToggleBlock}
                                        className={`inline-flex items-center px-3 py-1 text-sm text-white rounded-lg transition-colors ${job.blocked ? "bg-gray-500" : "bg-red-500 hover:bg-red-600"
                                            }`}
                                        title={job.blocked ? "Unblock job" : "Block job"}
                                    >
                                        <Ban size={16} className="mr-1" />
                                        {job.blocked ? "Blocked" : "Block"}
                                    </button>
                                </div>
                            </div>

                        );
                    })
                ) : (
                    <p className="text-center text-gray-500 mt-4">No jobs found.</p>
                )}

            </div>
            {modalOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-8">
                        <h2 className="text-2xl font-bold text-gray-800 mb-6 border-b pb-2">📝 Job Details</h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-gray-700">
                            <div>
                                <h4 className="text-sm font-semibold text-gray-500">Title</h4>
                                <p className="text-lg font-medium text-gray-900">{form.title || '—'}</p>
                            </div>
                            <div>
                                <h4 className="text-sm font-semibold text-gray-500">Category</h4>
                                <p className="text-lg font-medium text-gray-900">{form.category || '—'}</p>
                            </div>
                            <div>
                                <h4 className="text-sm font-semibold text-gray-500">Location</h4>
                                <p className="text-lg font-medium text-gray-900">{form.location || '—'}</p>
                            </div>
                            <div>
                                <h4 className="text-sm font-semibold text-gray-500">Salary</h4>
                                <p className="text-lg font-medium text-green-600">₹ {form.salary || '—'}</p>
                            </div>
                            <div>
                                <h4 className="text-sm font-semibold text-gray-500">Experience Level</h4>
                                <p className="text-lg font-medium text-gray-900">{form.level || '—'}</p>
                            </div>
                            <div>
                                <h4 className="text-sm font-semibold text-gray-500">Preferences</h4>
                                <p className="text-lg font-medium text-gray-900">{form.preferences || '—'}</p>
                            </div>
                            <div>
                                <h4 className="text-sm font-semibold text-gray-500">Start Time</h4>
                                <p className="text-lg font-medium text-gray-900">{form.startingTime || '—'}</p>
                            </div>
                            <div>
                                <h4 className="text-sm font-semibold text-gray-500">End Time</h4>
                                <p className="text-lg font-medium text-gray-900">{form.endingTime || '—'}</p>
                            </div>
                            <div className="md:col-span-2">
                                <h4 className="text-sm font-semibold text-gray-500">Date</h4>
                                <p className="text-lg font-medium text-gray-900">{form.date?.substring(0, 10) || '—'}</p>
                            </div>
                            <div className="md:col-span-2">
                                <h4 className="text-sm font-semibold text-gray-500">Description</h4>
                                <SafeHtml as="p" className="text-gray-800 whitespace-pre-line" html={form.description || ''} />
                            </div>
                        </div>

                        <div className="flex justify-end mt-6">
                            <button
                                onClick={() => setModalOpen(false)}
                                className="px-5 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 border"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}


        </div>
    );
};

export default AdminJobs;
