import React, { useEffect, useState } from "react";
import { useStripe, useElements, CardElement } from "@stripe/react-stripe-js";
import { ToastContainer, toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import "react-toastify/dist/ReactToastify.css";
import { useNursedata, useNursePayment } from "../store";

const NursePaymentPage = () => {
    const fetchNurse = useNursedata((state) => state.fetchNurse)
    const stripe = useStripe();
    const elements = useElements();
    const navigate = useNavigate();
    const nurse = useNursedata((state) => state.Nurse)
    console.log(nurse._id)
    const { clientSecret, createPaymentIntent, confirmAgreement, loading, error } = useNursePayment();

    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        createPaymentIntent(); // ₹500 by default (50000 paise)
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!stripe || !elements || !clientSecret) return;

        setProcessing(true);
        await createPaymentIntent();
        if (!clientSecret) {
            toast.error("Failed to initialize payment");
            setProcessing(false);
            return;
        }
        const cardElement = elements.getElement(CardElement);


        const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
            payment_method: {
                card: cardElement,
                billing_details: {
                    name: "Nurse User",
                    email: "nurse@example.com",
                },
            },
        });

        if (error) {
            toast.error(error.message);
            setProcessing(false);
        } else if (paymentIntent.status === "succeeded") {
            toast.success("Payment successful!");
            // The server confirms with Stripe and sets the agreement (the
            // webhook may already have). Wait until the profile shows it.
            await confirmAgreement(paymentIntent.id);
            let agreed = false;
            for (let attempt = 0; attempt < 10 && !agreed; attempt += 1) {
                await fetchNurse(nurse._id);
                agreed = useNursedata.getState().Nurse?.agreement === true;
                if (!agreed) await new Promise((resolve) => setTimeout(resolve, 1000));
            }
            if (!agreed) {
                toast.info("Payment received - your account will be activated shortly.");
            }
            navigate("/agreement", { replace: true });
        } else {
            toast.error("Payment failed.");
            setProcessing(false);
        }
    };

    return (
        <div className="min-h-screen flex justify-center items-center bg-gray-100 p-6">
            <form onSubmit={handleSubmit} className="bg-white p-8 rounded-xl shadow-lg w-full max-w-md">
                <h2 className="text-2xl font-bold mb-4 text-center">Pay Agreement Fee</h2>

                <p className="text-gray-600 mb-4 text-center">
                    Please pay the one-time agreement fee of ₹500 to activate your account.
                </p>

                <div className="mb-4">
                    <label className="block text-sm font-medium mb-1">Card Details</label>
                    <div className="border p-3 rounded-md">
                        <CardElement />
                    </div>
                </div>

                {error && <p className="text-red-500 text-sm mt-2">{error}</p>}

                <button
                    type="submit"
                    disabled={!stripe || loading || processing || !clientSecret}
                    className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                    {processing ? "Processing..." : "Pay ₹500"}
                </button>
            </form>
            <ToastContainer />
        </div>
    );
};

export default NursePaymentPage;
