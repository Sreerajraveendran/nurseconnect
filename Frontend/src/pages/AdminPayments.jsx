import React, { useEffect } from 'react';
import { usePayment } from '../Zustand/zustanditems';
import PaymentsTable from '../components/PaymentsTable';

const AdminPayments = () => {
    const { stripeData, loading, error, fetchStripeDetails } = usePayment();

    useEffect(() => {
        fetchStripeDetails();
    }, []);
    const usdAmount = ((stripeData?.balance?.available?.[0]?.amount ?? 0) / 100).toFixed(2);
    const conversionRate = 83; // Example rate
    const inrAmount = usdAmount * conversionRate;
    if (loading) return <p>Loading Stripe data...</p>;
    if (error) return <p className="text-red-500">Error: {error}</p>;
    return (
        <div>
            <div className='flex justify-between mb-4'>
                <h2 className="text-xl font-bold ">Stripe Dashboard</h2>
                <a
                    href="https://dashboard.stripe.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block px-4 py-2 bg-blue-700 text-white rounded hover:bg-blue-800 transition "
                >
                    Open Stripe Dashboard
                </a>
            </div>
            <div className="mb-6 p-6  rounded-2xl shadow-md bg-gradient-to-r from-purple-100 via-indigo-100 to-blue-100 flex flex-col items-center text-center">
                <h3 className="text-lg font-semibold text-gray-800 mb-1">Total Transaction Amount</h3>
                <div className="text-2xl font-bold text-indigo-600">
                    ₹{inrAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
            </div>

            <PaymentsTable stripeData={stripeData} />



        </div>
    );
};

export default AdminPayments;
