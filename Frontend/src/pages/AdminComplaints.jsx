import React, { useEffect, useState } from "react";
import { useComplaint } from "../Zustand/zustanditems";
import moment from "moment";
import ComplaintImages from "../components/ComplaintImages";

const AdminComplaint = () => {
    const { allComplaints, fetchAllComplaints } = useComplaint();
    const [selectedComplaint, setSelectedComplaint] = useState(null);
    const complaintread = useComplaint((state) => state.complaintRead)
    useEffect(() => {
        fetchAllComplaints();
    }, []);
    console.log(allComplaints)
    const handleSelectMessage = async (msg) => {
        setSelectedComplaint(msg);
        console.log(msg._id)
        if (!msg.read) {
            await complaintread(msg._id, true);
        }

        const updated = allComplaints.find(n => n._id === msg._id);
        setSelectedComplaint(updated || msg);
    };
    return (
        <div className="flex h-[90vh] bg-gray-100">
            {/* Sidebar - Complaint List */}
            <div className="w-1/4 border-r overflow-y-auto bg-white">
                <div className="p-4 text-lg font-semibold border-b bg-blue-600 text-white rounded-md mb-1"> Complaints</div>
                {allComplaints.length === 0 ? (
                    <div className="p-6 text-gray-500">No complaints found.</div>
                ) : (
                    allComplaints.map((comp) => {
                        // Determine who complaint is about
                        const aboutName = comp.nurse?.name || comp.user?.name || "Unknown";

                        return (
                            <div
                                key={comp._id}
                                onClick={() => handleSelectMessage(comp)}
                                className={`cursor-pointer p-4 rounded-lg transition duration-150 shadow-sm mb-1 ${selectedComplaint?._id === comp._id
                                    ? 'bg-blue-100 text-blue-800 font-semibold border-l-4 border-blue-600'
                                    : 'hover:bg-blue-600 hover:text-white'
                                    }`}
                            >
                                <div className="flex justify-between items-center">
                                    <h3 className="font-semibold text-gray-800"> {aboutName}</h3>
                                    <span className="text-xs text-gray-500">{moment(comp.createdAt).fromNow()}</span>
                                </div>
                                <p className="text-sm text-gray-600 truncate">{comp.complaint}</p>
                                {!comp.read && <span className="text-blue-500 text-xs font-bold hover:text-white">New</span>}

                            </div>
                        );
                    })
                )}

            </div>

            {/* Detail View */}
            <div className="flex-1 p-6 overflow-y-auto">
                {selectedComplaint ? (
                    <div>
                        <h2 className="text-2xl font-bold mb-2 text-gray-800">
                            Complaint from {selectedComplaint.nurse?.name || selectedComplaint.user?.name || "Unknown"}

                        </h2>
                        <div className="text-gray-700 whitespace-pre-wrap mb-4">
                            {selectedComplaint.complaint}
                        </div>

                        {selectedComplaint.images?.length > 0 && (
                            <div >

                                <ComplaintImages images={selectedComplaint.images} />

                            </div>
                        )}

                    </div>
                ) : (
                    <div className="text-gray-500">Select a complaint to view details</div>
                )}
            </div>
        </div>
    );
};

export default AdminComplaint;
