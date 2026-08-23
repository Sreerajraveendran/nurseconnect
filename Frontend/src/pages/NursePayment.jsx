import React, { useEffect, useState } from "react";
import { useNursedata } from "../Zustand/zustanditems";
import { useNursePayment } from "../Zustand/zustanditems";
import Navbar from "../components/Navbar";
import { UserCircle, ExternalLink } from "lucide-react";

const NursePayment = () => {
    const nurse = useNursedata((state) => state.Nurse);
    const nurseId = nurse?._id;
    const [showDetails, setShowDetails] = useState(false);

    const {
        createStripeAccount,
        fetchStripeAccountInfo,
        getStripeLoginLink,
        accountInfo,
        loading,
        error,
    } = useNursePayment();

    useEffect(() => {
        if (nurseId) {
            fetchStripeAccountInfo(nurseId);
        }
    }, [nurseId]);

    const handleCreateAccount = async () => {
        const url = await createStripeAccount(nurseId);
        if (url) {
            window.location.href = url;
        }
    };

    const handleStripeLogin = async () => {
        const url = await getStripeLoginLink(nurseId);
        if (url) {
            window.open(url, "_blank");
        }
    };

    const createdTimestamp = accountInfo?.individual?.created;
    const createdDate = createdTimestamp ? new Date(createdTimestamp * 1000) : null;
    const readableDate = createdDate?.toLocaleDateString();
    const readableTime = createdDate?.toLocaleTimeString();

    const usdAmount = accountInfo?.balance?.pending?.[0]?.amount
        ? accountInfo?.balance?.pending[0].amount / 100
        : 0;
    const exchangeRate = 83.2;
    const inrAmount = usdAmount * exchangeRate;
    console.log(accountInfo)


    return (
        <div className="relative min-h-screen bg-gray-50">
            <div className="fixed top-0 left-0 right-0 z-50">
                <Navbar />
            </div>

            {/* If account exists */}
            {accountInfo && (
                <div className="fixed top-4 right-4 z-50 cursor-pointer mt-14" onClick={() => setShowDetails(!showDetails)}>
                    <UserCircle className="w-10 h-10 text-blue-600 hover:text-blue-800 transition" />
                </div>
            )}

            {/* Centered Balance Card */}
            {accountInfo ? (
                <div className="flex justify-center items-center min-h-screen">
                    <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-200 w-full max-w-sm text-center">
                        <h2 className="text-xl font-bold text-gray-800 mb-2">Available Balance</h2>
                        <p className="text-3xl font-semibold text-green-600">₹{inrAmount.toFixed(2)}</p>
                    </div>
                </div>
            ) : (
                // If no account
                <div className="flex justify-center items-center min-h-screen">
                    <div className="text-center">
                        <button
                            onClick={handleCreateAccount}
                            disabled={loading}
                            className="bg-blue-600 text-white px-6 py-3 rounded-xl shadow-md hover:bg-blue-700 transition"
                        >
                            {loading ? "Creating Account..." : "Create Stripe Account"}
                        </button>
                        {error && <p className="text-red-500 mt-2">{error}</p>}
                    </div>
                </div>
            )}

            {/* Account Info Modal */}
            {showDetails && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-40">
                    <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200 w-full max-w-md relative">
                        <button
                            onClick={() => setShowDetails(false)}
                            className="absolute top-2 right-3 text-gray-500 hover:text-gray-700 text-lg"
                        >
                            ✕
                        </button>

                        <h2 className="text-xl font-bold text-gray-800 mb-4">Stripe Account Details</h2>

                        <div className="space-y-3 text-sm text-gray-700">
                            <p><span className="font-medium text-gray-600">Account ID:</span> {accountInfo?.id}</p>
                            <p><span className="font-medium text-gray-600">Email:</span> {accountInfo?.email}</p>
                            <p><span className="font-medium text-gray-600">Name:</span> {accountInfo?.business_profile?.name}</p>
                            <p><span className="font-medium text-gray-600">Created:</span> {readableDate} at {readableTime}</p>
                            <p><span className="font-medium text-gray-600">Payment Delay:</span> {accountInfo?.settings?.payouts?.schedule?.delay_days} days</p>
                            <p><span className="font-medium text-gray-600">Payouts Enabled:</span>
                                <span className={accountInfo?.payouts_enabled ? "text-green-600 font-semibold" : "text-red-500 font-semibold"}>
                                    {accountInfo?.payouts_enabled ? " Yes" : " No"}
                                </span>
                            </p>
                            <p><span className="font-medium text-gray-600">Details Submitted:</span>
                                <span className={accountInfo?.details_submitted ? "text-green-600 font-semibold" : "text-red-500 font-semibold"}>
                                    {accountInfo?.details_submitted ? " Yes" : " No"}
                                </span>
                            </p>
                        </div>
                        <button
                            onClick={handleStripeLogin}
                            className="flex items-center gap-2 text-blue-600 underline mt-2"
                        >
                            <ExternalLink className="w-4 h-4" />
                            View Stripe Profile
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};



export default NursePayment;
