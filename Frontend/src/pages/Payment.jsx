import React, { useEffect } from 'react'
import { useNavigate } from "react-router-dom";
import { useState } from 'react';
import { useAttendance, useUserdata } from '../Zustand/zustanditems';
import moment from 'moment';
import { PayButton } from '../Buttons/PayButton';
const Payment = () => {
    const navigate = useNavigate()

    const user = useUserdata(state => state.user);

    const { getAttendance, allAttendance } = useAttendance()
    useEffect(() => {
        getAttendance()
    }, [getAttendance])
    console.log(allAttendance)




    return (


        <div className="max-w-4xl mx-auto p-6 mt-10 bg-white rounded-2xl shadow-lg">
            <h2 className="text-3xl font-bold mb-8 text-center text-blue-800">Pending Payments</h2>

            {allAttendance
                .filter(attent => attent?.attendanceData?.notificationdata?.job?.user?.name === user.name && attent.payment === false)

                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                .map((attent, index) => {
                    const job = attent?.attendanceData?.notificationdata?.job;
                    const nurse = attent?.attendanceData?.notificationdata?.nurse;
                    return (
                        <div
                            key={index}
                            className="bg-gray-100 rounded-xl shadow p-5 mb-6 transition hover:shadow-md"
                        >
                            <div className="text-gray-700 mb-4">
                                <p className="mb-1">
                                    <span className="font-semibold text-gray-800">Nurse:</span> {nurse?.name} ({nurse?.address})
                                </p>
                                <p className="mb-1">
                                    <span className="font-semibold text-gray-800">Job:</span> {job?.category}
                                </p>
                                <p className="mb-1">
                                    <span className="font-semibold text-gray-800">Date:</span>{' '}
                                    {moment(job?.date).format('DD/MM/YYYY')}
                                </p>
                                <p>
                                    <span className="font-semibold text-gray-800">Time:</span> {job?.startingTime} – {job?.endingTime}
                                </p>
                            </div>

                            <PayButton
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white text-lg font-semibold py-3 rounded-lg transition duration-200"
                                onClick={() => navigate(`/paymentStripe/${attent._id}`)} // You may want to pass the specific `attent` here
                            >
                                Pay ₹{job?.salary}
                            </PayButton>
                        </div>
                    );
                })}
        </div>

    );
};









export default Payment