import { BadgeCheck, XCircle, Clock } from "lucide-react";

const PayHistoryCard = ({ pay }) => {
    const status = pay?.status;
    const amount = pay.amount
    const date = pay.updatedAt
    const referenceId = pay.paymentIntentId
    const payTo = pay.nurse.name
    const payFor = pay.job.category
    const workingDate = (pay.job.date)
    const getStatusIcon = () => {
        switch (status) {
            case "succeeded":
                return <BadgeCheck className="text-green-500" />;
            case "failed":
                return <XCircle className="text-red-500" />;
            case "processing":
                return <Clock className="text-yellow-500" />;
            default:
                return null;
        }
    };

    const formatDate = (dateStr) =>
        new Date(dateStr).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    const workDate = (dateStr) =>
        new Date(dateStr).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    return (
        <div className="bg-white shadow-md rounded-2xl p-4 flex flex-col gap-3 border mt-20">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">₹{amount}</h3>
                <div className="flex items-center gap-2">
                    {getStatusIcon()}
                    <span
                        className={`text-sm font-medium ${status === "Success"
                            ? "text-green-600"
                            : status === "Failed"
                                ? "text-red-600"
                                : "text-yellow-600"
                            }`}
                    >
                        {status}
                    </span>
                </div>
            </div>
            <div className="text-sm text-gray-600">
                <p>Date: <span className="text-gray-800">{formatDate(date)}</span></p>
                <p>Ref ID: <span className="text-gray-800">{referenceId}</span></p>
                <p>Pay to: <span className="text-gray-800">{payTo}</span></p>
                <p>Pay for: <span className="text-gray-800">{payFor}</span></p>
                <p>Working date: <span className="text-gray-800">{workDate(workingDate)}</span></p>

            </div>
        </div >
    );
};

export default PayHistoryCard;
