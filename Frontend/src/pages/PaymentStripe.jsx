import React, { useEffect, useState } from "react";
import { useStripe, useElements, CardElement } from "@stripe/react-stripe-js";
import { usePayment } from "../store";
import { useUserdata, useAttendance } from "../store";
import { useParams, useNavigate } from "react-router-dom";
import moment from "moment";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Loading from "../components/Loading";

const PaymentStripe = () => {
    const stripe = useStripe();
    const elements = useElements();
    const navigate = useNavigate();

    const user = useUserdata((state) => state.user);
    const { id } = useParams();
    const { attendanceFromId, fetchattendancebyId } = useAttendance();

    // Destructure all relevant payment actions and state from store
    const {
        createPayment,
        resetPayment,
        clientSecret,
        loading,
        error,
        updatePaymentStatus,
        paymentId,
    } = usePayment();

    const [loadings, setLoading] = useState(false);

    // The store starts as null and may still hold a previously opened record,
    // so only use it once it is the attendance this URL asks for.
    const record = attendanceFromId?._id === id ? attendanceFromId : null;
    const job = record?.attendanceData?.notificationdata?.job;
    const nurse = record?.attendanceData?.notificationdata?.nurse;

    // Fetch attendance data by ID on mount or when ID changes
    useEffect(() => {
        if (id) {
            fetchattendancebyId(id);
        }
    }, [id]);

    // Reset payment data when component unmounts
    useEffect(() => {
        return () => {
            resetPayment();
        };
    }, [resetPayment]);

    // IMPORTANT: Reset and create new payment whenever nurse or job changes

    const handleSubmit = async (e) => {
        e.preventDefault();

        const amount = job?.salary;
        const currency = "inr";

        console.log("Creating payment with:", { user, job, nurse, amount, currency });

        if (!stripe || !elements) {
            toast.error("Stripe.js has not loaded yet.");
            return;
        }

        let secret = clientSecret;
        if (!secret) {
            const result = await createPayment({
                user: user._id,
                job: job._id,
                nurse: nurse._id,
                attendance: record._id,
                amount,
                currency,
            });

            // CreatePayment doesn't return anything, so you should just use clientSecret from Zustand again
            secret = usePayment.getState().clientSecret;
        }

        // Read the id from the store now: the `paymentId` captured at render
        // is still null for a payment created a moment ago, which skipped the
        // status sync below and left the record "processing" after a success.
        const currentPaymentId = usePayment.getState().paymentId ?? paymentId;

        if (!secret) {
            toast.error("Payment could not be initialized");
            return;
        }

        setLoading(true);

        const cardElement = elements.getElement(CardElement);
        if (!cardElement) {
            toast.error("Please enter card details");
            setLoading(false);
            return;
        }

        const result = await stripe.confirmCardPayment(secret, {
            payment_method: {
                card: cardElement,
                billing_details: {
                    name: user?.name,
                    email: user?.email,
                },
            },
        });

        if (result.error) {
            if (currentPaymentId) {
                await updatePaymentStatus({ paymentId: currentPaymentId, status: "failed" });
            }

            setLoading(false);
            navigate("/payment-failure");
        } else if (result.paymentIntent.status === "succeeded") {
            // The shift is marked paid by the server once Stripe confirms the
            // payment (webhook, or this sync as a fallback) - not from here.
            if (currentPaymentId) {
                await updatePaymentStatus({ paymentId: currentPaymentId, status: "succeeded" });
            }

            setLoading(false);
            navigate("/payment-success", {
                state: { job, nurse },
            });
        }
    };



    // Until the attendance record has loaded there is nothing to pay for.
    if (!record) {
        return (
            <div className="min-h-screen flex justify-center items-center">
                <Loading />
            </div>
        );
    }

    return (
        <>
            <div className="min-h-screen flex justify-center items-center p-6 bg-gray-50">
                <form onSubmit={handleSubmit} className="bg-white p-8 rounded-xl shadow-lg w-full max-w-lg">
                    {loadings && (
                        <div className="absolute inset-0 bg-white flex justify-center items-center z-10">
                            <Loading />
                        </div>
                    )}

                    <h2 className="text-2xl font-bold mb-6">Billing Info</h2>

                    <div className="mb-4">
                        <label className="block mb-2 text-sm font-medium">Card Details</label>
                        <div className="border p-3 rounded-lg">
                            <CardElement />
                        </div>
                    </div>

                    {job && nurse && (
                        <div className="mb-4 text-gray-700">
                            <p><strong>Amount:</strong> ₹{job.salary}</p>
                            <p><strong>To:</strong> {nurse.name}</p>
                            <p><strong>Date:</strong> {moment().format("DD/MM/YYYY")}</p>
                        </div>
                    )}
                    <p className="text-sm text-gray-500 mt-4">
                        for working {job?.category}
                    </p>
                    {error && <p className="text-red-500 text-sm mt-2">{error}</p>}

                    <button
                        type="submit"
                        disabled={!stripe || loading}
                        className="w-full py-3 mt-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                    >
                        {loading ? "Processing..." : "Pay Now"}
                    </button>
                </form>
            </div>
            <ToastContainer />
        </>
    );
};

export default PaymentStripe;
