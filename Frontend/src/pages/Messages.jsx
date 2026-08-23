import { BASE_URL } from "../config/env.js";
import React, { useState, useEffect } from 'react';
import { assets } from '../assets/assets';
import { useNotificationStore, useNursedata } from '../store';

const Messages = () => {
    // BASE_URL now comes from src/config/env.js
    const [selectedMessage, setSelectedMessage] = useState(null);

    const notificationUpdate = useNotificationStore(state => state.notificationUpdate);
    const { allnotifications, getNotifications } = useNotificationStore();
    const nurse = useNursedata(state => state.Nurse);

    useEffect(() => {
        const interval = setInterval(() => {
            getNotifications();
        }, 1000);

        return () => clearInterval(interval);
    }, []);


    const handleSelectMessage = async (msg) => {
        setSelectedMessage(msg);

        if (!msg.read) {
            await notificationUpdate(msg._id, true);
        }

        const updated = allnotifications.find(n => n._id === msg._id);
        setSelectedMessage(updated || msg);
    };

    if (!nurse?._id) {
        return <div><h2 className="text-xl font-bold mb-4">Messages</h2></div>
    }

    return (
        <div className="flex flex-col sm:flex-row h-screen bg-gray-100">
            {/* Sidebar */}
            <div className="w-full sm:w-1/3 border-r border-gray-300 p-4 overflow-y-auto bg-white shadow-md">
                <div className='flex gap-1 max-md:hidden'>
                    <img src={assets.inbox_icon} className="w-5 mt-2 h-5" alt="" />
                    <h2 className="text-2xl font-semibold mb-2 text-gray-800">Inbox</h2>
                </div>
                <div className="space-y-4">
                    {allnotifications
                        .filter(msg => msg?.notificationdata?.nurse?._id === nurse._id)
                        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                        .map((msg) => (
                            <div
                                key={msg._id}
                                onClick={() => handleSelectMessage(msg)}
                                className={`cursor-pointer p-4 rounded-lg transition duration-150 shadow-sm ${selectedMessage?._id === msg._id
                                    ? 'bg-blue-100 text-blue-800 font-semibold border-l-4 border-blue-600'
                                    : !msg.read
                                        ? 'bg-blue-50 border-l-4 border-blue-500'
                                        : 'hover:bg-blue-600 hover:text-white'}`}
                            >
                                <div className="flex items-center gap-2 overflow-hidden
                                ">
                                    <img
                                        src={`${BASE_URL}${msg?.notificationdata?.job?.user?.image}`}
                                        className='w-7 h-7 rounded-full'
                                        alt=""
                                    />
                                    <span className="text-md font-medium text-gray-800">
                                        {msg.notificationdata.job.user.name}
                                    </span>
                                    {!msg.read && <span className="text-blue-500 text-xs font-bold">New</span>}
                                </div>
                            </div>
                        ))}
                </div>
            </div>

            {/* Message Detail */}
            <div className="w-full sm:w-2/3 h-full p-8 overflow-y-auto bg-gray-50">
                {selectedMessage ? (
                    <div className="transition-all duration-300">
                        <p className="text-sm text-gray-500 mb-6">
                            From: {selectedMessage.notificationdata.job.user.name}
                        </p>
                        <div className="text-lg text-gray-700 leading-relaxed">
                            {selectedMessage.description}
                        </div>
                    </div>
                ) : (
                    <div className="flex items-center justify-center h-full text-gray-400 text-lg">
                        Select a message to read
                    </div>
                )}
            </div>
        </div>
    );


};

export default Messages;
