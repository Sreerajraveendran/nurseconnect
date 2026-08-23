import { BadgeCheck, XCircle, Clock } from "lucide-react";

const AppliedJobCard = ({ msg }) => {
    const isAccepted = msg?.accepted;
    const job = msg?.job;
    const user = msg?.nurse;

    // If job is missing, don't render the card
    if (!job || !job.title || !user || !job.location) {
        return null;
    }

    const statusStyles = {
        Accepted: {
            icon: <BadgeCheck className="text-green-500" />,
            text: "Accepted",
            textColor: "text-green-600",
            bgColor: "bg-green-100",
        },
        Rejected: {
            icon: <XCircle className="text-red-500" />,
            text: "Rejected",
            textColor: "text-red-600",
            bgColor: "bg-red-100",
        },
        pending: {
            icon: <Clock className="text-yellow-500" />,
            text: "Pending",
            textColor: "text-yellow-600",
            bgColor: "bg-yellow-100",
        },
    };

    const currentStatus =
        statusStyles[String(isAccepted)] || statusStyles.pending;

    return (
        <div className="w-full mt-20 max-w-md mx-auto bg-white shadow-md rounded-2xl p-6 flex justify-between items-center hover:shadow-lg transition-shadow mb-4">
            <div>
                <h3 className="text-lg font-semibold text-gray-800">{job.title}</h3>
                <p className="text-sm text-gray-600">{user.name}</p>
                <p className="text-sm text-gray-500">{job.location}</p>
                {msg.appliedAt && (
                    <p className="text-xs text-gray-400 mt-1">
                        Applied on: {new Date(msg.appliedAt).toLocaleDateString()}
                    </p>
                )}
            </div>
            <div
                className={`flex items-center gap-2 px-3 py-1 rounded-full ${currentStatus.bgColor}`}
            >
                {currentStatus.icon}
                <span className={`text-sm font-medium ${currentStatus.textColor}`}>
                    {currentStatus.text}
                </span>
            </div>
        </div>
    );
};

export default AppliedJobCard;
