import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAttendance, useComplaint, useNotificationStore, useUserdata } from "../Zustand/zustanditems";
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { CircleCheck, Eye, X } from "lucide-react";
import { useStripe } from "@stripe/react-stripe-js";
import { useNursePayment } from "../Zustand/zustanditems"; // Your Zustand store
import moment from "moment";
import { BASE_URL } from "../../config";
const Attendance = () => {
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [emailExists, setEmailExists] = useState(false);
    const [showImage, setShowImage] = useState(false);
    const [matchedNurse, setMatchedNurse] = useState(null);
    const [showAttendanceModal, setShowAttendanceModal] = useState(false);
    const [selectedNotification, setSelectedNotification] = useState(null);
    const user = useUserdata((state) => state.user)
    console.log(user)
    const { allnotifications, getNotifications } = useNotificationStore();
    const [searchTerm, setSearchTerm] = useState("");
    const addAttendance = useAttendance(state => state.addAttendance)
    const { getAttendance, allAttendance } = useAttendance()
    const { createComplaint } = useComplaint();

    useEffect(() => {
        getAttendance()
    }, [getAttendance])
    console.log(allAttendance)
    useEffect(() => {
        getNotifications()
    }, [getNotifications])

    const reporthandle = async (e, item) => {
        const userId = user._id;
        const autoText = `The nurse ${item?.notificationdata?.nurse?.name || "Nurse"} didn't attend the shift for the job "${item?.notificationdata?.job?.category || "Job"}" scheduled on ${moment(item?.notificationdata?.job?.date).format("DD/MM/YYY") || "the assigned date"} from ${item?.notificationdata?.job?.startingTime || "start time"} to ${item?.notificationdata?.job?.endingTime || "end time"}.`;

        console.log(item)
        const selectedImages = [];

        // Use autoText directly, not complaintText (which is outdated here)
        const result = await createComplaint({
            userId,
            complaint: autoText,
            images: selectedImages,
        });

        if (result.success) {
            alert("Complaint submitted!");
        } else {
            alert(result.message);
        }
    };


    const handleSubmit = async (e) => {
        e.preventDefault();


        const trimmedEmail = email.trim().toLowerCase();
        const trimmedOtp = otp.trim();
        const trimmedCategory = searchTerm.trim().toLowerCase();
        function resetForm() {
            setEmail('');
            setSearchTerm('')
            setOtp('');

        }

        const matchedNotifications = allnotifications.filter((notif) => {
            const notifEmail = notif.notificationdata?.nurse?.email?.trim().toLowerCase() || "";
            const notifCategory = notif.notificationdata?.job?.category?.trim().toLowerCase() || "";
            const notifOtp = notif.otp?.toString().trim();

            const emailMatch = trimmedEmail === notifEmail;
            const categoryMatch = trimmedCategory === notifCategory;
            const otpMatch = trimmedOtp === notifOtp;

            console.log("Entered:", { email: trimmedEmail, category: trimmedCategory, otp: trimmedOtp });
            console.log("Notification values:", { email: notifEmail, category: notifCategory, otp: notifOtp });
            console.log(`Checking match: email(${emailMatch}), category(${categoryMatch}), otp(${otpMatch})`);

            return notif.accepted && emailMatch && categoryMatch && otpMatch;
        });

        if (matchedNotifications.length === 0) {
            toast.error("No matching job found or OTP incorrect.");
            return;
        }

        for (const notif of matchedNotifications) {
            try {
                await addAttendance(notif._id, true);
                resetForm()
                setShowAttendanceModal(false)
                toast.success(`Attendance added for: ${notif._id}`);

            } catch (error) {
                toast.error(`Error adding attendance for ${notif._id}: ${error.message}`);
            }
        }


    };
    const isFutureJob = (job) => {
        if (!job?.date || !job?.startingTime) return false;

        const jobDate = new Date(job.date);
        const [hours, minutes] = job.startingTime.split(':').map(Number);
        jobDate.setHours(hours, minutes, 0, 0);

        const now = new Date();

        console.log('Job datetime:', jobDate.toString());
        console.log('Now:', now.toString());
        console.log('isFutureJob:', jobDate > now);

        return jobDate > now;
    };


    useEffect(() => {
        const exists = allnotifications.some((notif) =>
            notif.notificationdata?.nurse?.email?.trim().toLowerCase() === email.trim().toLowerCase()
        );
        setEmailExists(exists);
    }, [email, allnotifications]);
    useEffect(() => {
        const matched = allnotifications.find(
            (notif) =>
                notif.notificationdata?.nurse?.email?.trim().toLowerCase() ===
                email.trim().toLowerCase()
        );
        setMatchedNurse(matched?.notificationdata?.nurse || null);
        setShowImage(false); // reset image visibility on email change
    }, [email, allnotifications]);
    const isToday = (inputDate) => {
        const jobDate = new Date(inputDate);
        const today = new Date();

        return (
            jobDate.getFullYear() === today.getFullYear() &&
            jobDate.getMonth() === today.getMonth() &&
            jobDate.getDate() === today.getDate()
        );
    };
    const attendedIds = allAttendance.map(attend => attend.attendanceData._id);
    const todayUnverifiedAttendances = allnotifications.filter(
        (item) =>
            item.attendance !== true &&
            item.report !== true &&
            isToday(item?.notificationdata?.job?.date) &&
            !attendedIds.includes(item._id)
    );

    console.log(allnotifications)
    return (
        <>

            <div className="flex items-center justify-center min-h-screen bg-gray-100">
                <div className="grid grid-cols-1 gap-4  mx-20 w-full">
                    {todayUnverifiedAttendances.length === 0 ? (
                        <div className="text-center text-gray-500 py-6 text-lg font-medium">
                            🎉 No more attendance to verify today!
                        </div>
                    ) : (
                        todayUnverifiedAttendances.map((item, index) => (
                            <div
                                key={index}
                                className="bg-white shadow rounded-lg p-4 flex justify-between items-center "
                            >
                                <div>
                                    <h3 className="font-semibold text-lg">
                                        {item?.notificationdata?.nurse?.name || "Unknown Nurse"}
                                    </h3>
                                    <p className="text-sm text-gray-600">
                                        {item?.notificationdata?.job?.category || "No job title"}
                                    </p>
                                </div>
                                {isFutureJob(item?.notificationdata?.job) ? (
                                    <button
                                        onClick={() => {
                                            setSelectedNotification(item);
                                            setShowAttendanceModal(true);
                                            setEmail(item?.notificationdata?.nurse?.email || "");
                                            setSearchTerm(item?.notificationdata?.job?.category || "");
                                        }}
                                        className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
                                    >
                                        Verify Attendance
                                    </button>
                                ) : (
                                    <button onClick={(e) => reporthandle(e, item)} className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700">
                                        Report
                                    </button>
                                )}




                            </div>
                        ))
                    )}
                </div>


                {showAttendanceModal && selectedNotification && (
                    <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center">
                        <motion.div
                            className="bg-white p-8 rounded-2xl shadow-lg w-full max-w-md relative"
                            initial={{ opacity: 0, y: -30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5 }}
                        >
                            <button
                                onClick={() => setShowAttendanceModal(false)}
                                className="absolute top-3 right-3 text-gray-500 hover:text-gray-800"
                            >
                                <X size={20} />
                            </button>

                            <h2 className="text-2xl font-semibold mb-6 text-center">Attendance Verification</h2>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="relative">
                                    <label className="block text-sm font-medium text-gray-700">Email</label>
                                    <input
                                        type="email"
                                        className="mt-1 w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 pr-10"
                                        value={email}
                                        readOnly
                                    />

                                    {emailExists && email && (
                                        <CircleCheck className="absolute right-9 top-9 bg-green-500 text-white rounded-full " size={20} />

                                    )}
                                    {matchedNurse && (
                                        <button
                                            type="button"
                                            onClick={() => setShowImage((prev) => !prev)}
                                            className="absolute right-2 top-9 text-blue-600 hover:text-blue-800"
                                        >
                                            <Eye size={20} />
                                        </button>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700">job Title</label>
                                    <input
                                        type="text"
                                        placeholder="Search or select a category"
                                        value={searchTerm}
                                        readOnly
                                        className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />


                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">OTP</label>
                                    <input
                                        type="text"
                                        className="mt-1 w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        value={otp}
                                        onChange={(e) => setOtp(e.target.value)}
                                        required
                                    />
                                </div>
                                <motion.button
                                    type="submit"
                                    className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700"
                                    whileTap={{ scale: 0.95 }}
                                    whileHover={{ scale: 1.03 }}
                                >
                                    Submit Attendance
                                </motion.button>
                            </form>
                        </motion.div>
                    </div>
                )}
                {showImage && matchedNurse && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="relative bg-white rounded-lg shadow-lg max-w-3xl p-4">
                            <button
                                onClick={() => setShowImage(false)}
                                className="absolute top-2 right-2 text-gray-600 hover:text-black text-xl"
                                aria-label="Close Image"
                            >
                                ✕
                            </button>
                            <img
                                src={
                                    matchedNurse.image
                                        ? `${BASE_URL}/uploads/${matchedNurse.image}`
                                        : "/placeholder.jpg"
                                }
                                alt="Nurse"
                                className="w-64 h-64 rounded-md border object-cover"
                            />
                        </div>
                    </div>
                )}

            </div>
            <ToastContainer />
        </>
    );
};

export default Attendance;
