import SafeHtml from "../components/SafeHtml.jsx";
import React, { useState, useEffect } from 'react'
import { manageJobsData } from '../assets/assets'
import { useNavigate } from 'react-router-dom'
import { useApplicationCountStore, usejobdetails, useUserdata } from '../store'
import moment from 'moment'
import { EyeIcon } from 'lucide-react'

const Managejobs = () => {
    const { applicationCounts, fetchApplicationCounts, loading, error } = useApplicationCountStore()
    const navigate = useNavigate()
    const [modalOpen, setModalOpen] = useState(false);
    const { jobs, fetchjobs } = usejobdetails();
    useEffect(() => {
        fetchjobs();
    }, [fetchjobs]);
    // Use Effect to load application counts on component mount
    useEffect(() => {
        fetchApplicationCounts()
        console.log("all apps", applicationCounts)
    }, [fetchApplicationCounts])

    const recruiter = useUserdata(state => state.user)
    console.log("user", recruiter)

    // Initialize state from localStorage or empty object
    const [visibleRows, setVisibleRows] = useState(() => {
        const savedState = localStorage.getItem('visibleRows');
        return savedState ? JSON.parse(savedState) : {};
    });

    // Update the localStorage when visibleRows change
    useEffect(() => {
        localStorage.setItem('visibleRows', JSON.stringify(visibleRows));
    }, [visibleRows]);

    const sendVisibility = usejobdetails(state => state.jobvisiblity)

    const toggleVisibility = (id) => {
        setVisibleRows(prev => {
            const newVisibility = !prev[id];
            sendVisibility(id, newVisibility); // Update the backend with visibility change

            return {
                ...prev,
                [id]: newVisibility,
            };
        });
    };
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
    const handleEdit = (job) => {
        setForm({ ...job });
        setModalOpen(true);
    };
    const jobdetails = jobs.map(job => job)

    return (
        <div className='container p-4 w-full mt-7'>
            {loading && <p>Loading...</p>}
            {error && <p>Error: {error}</p>}
            <div className='overflow-x-auto'>
                <table className="min-w-full border border-gray-300 shadow-lg rounded-lg overflow-hidden bg-white max-sm:text-sm">
                    <thead className="bg-gradient-to-r from-blue-500 to-blue-700 text-white">
                        <tr>
                            <th className="py-3 px-4 text-left max-md:hidden">#</th>
                            <th className="py-3 px-4 text-left">Job Title</th>
                            <th className="py-3 px-4 text-left">View</th>
                            <th className="py-3 px-4 text-left max-md:hidden">Date</th>
                            <th className="py-3 px-4 text-left">For</th>
                            <th className="py-3 px-4 text-left max-md:hidden">Location</th>
                            <th className="py-3 px-4 text-left">Applicants</th>
                            <th className="py-3 px-4 text-left">Visible</th>
                        </tr>
                    </thead>
                    <tbody>
                        {applicationCounts
                            .filter((item) => item.user === recruiter._id)
                            .sort((a, b) => new Date(b.jobdate) - new Date(a.jobdate))
                            .map((item, index) => (
                                <tr
                                    key={index}
                                    className="hover:bg-blue-50 transition-colors duration-200 text-gray-700"
                                >
                                    <td className="py-3 px-4 border-b max-md:hidden">{index + 1}</td>
                                    <td className="py-3 px-4 border-b font-semibold">{item.jobTitle}</td>

                                    <td className="py-3 px-4 border-b ">
                                        <button
                                            onClick={() =>
                                                handleEdit(jobs.find(job => job._id === item.jobId))
                                            }
                                            className="flex items-center gap-1 px-3 py-1.5 bg-blue-100 text-blue-700 hover:bg-blue-200 rounded-md transition duration-200 text-sm font-medium shadow-sm cursor-pointer"
                                        >
                                            <EyeIcon size={18} className="text-blue-600" />
                                            View
                                        </button>
                                    </td>

                                    <td className="py-3 px-4 border-b max-md:hidden">{item.date}</td>
                                    <td className="py-3 px-4 border-b text-blue-600">
                                        {moment(item?.jobdate).format("DD/MM/YYYY")}
                                    </td>
                                    <td className="py-3 px-4 border-b max-md:hidden">{item.location}</td>
                                    <td className="py-3 px-4 border-b text-green-600 font-medium">
                                        {item.count}
                                    </td>
                                    <td className="py-3 px-4 border-b">
                                        <button
                                            className={`px-3 py-1 rounded-lg font-medium transition-all duration-300 transform hover:scale-105 shadow-sm ${visibleRows[item.jobId]
                                                ? "bg-red-100 border border-red-400 text-red-700 hover:bg-red-200"
                                                : "bg-green-100 border border-green-400 text-green-700 hover:bg-green-200"
                                                }`}
                                            onClick={() => toggleVisibility(item.jobId)}
                                        >
                                            {visibleRows[item.jobId] ? "Hide" : "Visible"}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                    </tbody>
                </table>

            </div >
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
            <div className='mt-4 flex justify-end'>
                <button onClick={() => navigate('/dashboard/Add-job')} className='bg-black text-white py-2 px-4 rounded'>Add New</button>
            </div>
        </div >
    )
}

export default Managejobs
