import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useEmailVerification, useNursedata, usePhoneValidation } from '../store';
import { toast, ToastContainer } from 'react-toastify';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useEffect } from 'react';
import { Eye, EyeOff } from 'lucide-react';
const NurseRegistration = () => {
    const [otp, setOtp] = useState("");
    const [isOtpStep, setIsOtpStep] = useState(false); // Step 1: form, Step 2: OTP input

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '+91',
        password: '',
        confirmPassword: ''
    });
    const navigate = useNavigate()
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [resendCooldown, setResendCooldown] = useState(0);

    const createNurse = useNursedata((state) => state.CreateNurse)
    const { validatePhone, phoneStatus, loading, error } = usePhoneValidation();
    const {
        email: emailState,
        setEmail,
        sendCode,
        verifyCode,
        isCodeSent,
        isVerified,
        loading: emailLoading,
        error: emailError,
        clearError: clearEmailError,
    } = useEmailVerification();
    // useEffect(() => {
    //     if (formData.phone.trim().length > 3) {
    //         validatePhone(formData.phone);
    //     }
    // }, [formData.phone]);
    const handleChange = async (e) => {
        setFormData(prev => ({
            ...prev,
            [e.target.name]: e.target.value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault()
        const { name, email, phone, password } = formData;

        if (!name || !password || !phone || !email) {
            toast.error("Please fill out all fields.", {
                position: "top-right",
                autoClose: 2000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
                progress: undefined,
                theme: "light",
            });
            return
        }
        // if (!phoneStatus?.valid) {
        //     alert("Please enter a valid phone number.");
        //     return;
        // }
        if (formData.password !== formData.confirmPassword) {
            alert('Passwords do not match!');
            return;
        }
        setEmail(formData.email);
        setIsOtpStep(true);

        // ✅ Then send OTP
        const sent = await sendCode(formData.email);
        if (sent?.success) setResendCooldown(30);
        else toast.error(sent?.message || "Could not send the code. Try again.");
    };

    // Sends a fresh code only. Each new code replaces the previous one, so the
    // input is cleared and Resend is held for 30 s.
    const handleResendOtp = async () => {
        if (resendCooldown > 0 || emailLoading) return;
        const sent = await sendCode(emailState || formData.email);
        if (sent?.success) {
            setOtp("");
            setResendCooldown(30);
            toast.success("A new code was sent. Use the newest email.");
        } else {
            toast.error(sent?.message || "Could not send the code. Try again.");
        }
    };

    const handleVerifyOtp = async () => {
        const result = await verifyCode(emailState, otp); // use `emailState` instead of `formData.email`

        if (result?.success) {
            const { name, phone, email, password } = formData;

            const { success, message } = await createNurse({
                name, phone, email, password,
            });

            if (success) {
                toast.success("Account created successfully");
                setIsOtpStep(false);  // <---- RESET OTP step here
                setOtp("");           // Clear OTP input
                setFormData(prev => ({ ...prev, email: "" })); // Optional clear email or disable form

                setTimeout(() => {
                    navigate("/");
                }, 2000);
            } else {
                toast.error(message || "Signup failed");
            }
        } else {
            toast.error(result?.message || "Invalid OTP. Try again.");
        }
    };
    useEffect(() => {
        let timer;
        if (resendCooldown > 0) {
            timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
        }
        return () => clearTimeout(timer);
    }, [resendCooldown]);





    return (
        <>
            <div className="flex justify-center items-center mt-20 mb-10 bg-white">
                <div className="fixed top-0 left-0 right-0 bg-white">
                    <Navbar />
                </div>
                <div className="w-full max-w-md p-8 border border-gray-200 rounded-xl shadow-md min-h-80">
                    <h2 className="text-2xl font-bold text-center mb-6">Nurse Registration</h2>
                    <form onSubmit={isOtpStep ? (e) => { e.preventDefault(); handleVerifyOtp(); } : handleSubmit} className="space-y-4">
                        <input
                            type="text"
                            name="name"
                            placeholder="name"
                            value={formData.name}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                        />
                        <input
                            type="email"
                            name="email"
                            placeholder="Email"
                            value={formData.email}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                        />
                        <div>

                            <input type="tel"
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                placeholder="number"
                                className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            {loading && <p>Checking phone number...</p>}

                            {/* Show error */}
                            {error && <p className="text-red-600">{error}</p>}

                            {/* Show validation message */}
                            {phoneStatus && (
                                <p className={phoneStatus.valid ? "text-green-600" : "text-red-600"}>
                                    {phoneStatus.valid ? "Phone number is valid" : "Phone number is invalid"}
                                </p>
                            )}
                        </div>
                        <div className="relative">
                            <input
                                type={showPassword ? "text" : "password"}
                                name="password"
                                placeholder="Password"
                                value={formData.password}
                                onChange={handleChange}
                                className="w-full px-4 py-2 border rounded-md pr-10 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                required
                            />
                            <div
                                className="absolute inset-y-0 right-3 flex items-center cursor-pointer text-gray-500"
                                onClick={() => setShowPassword((prev) => !prev)}
                            >
                                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </div>
                        </div>
                        <div className="relative">
                            <input
                                type={showConfirmPassword ? "text" : "password"}
                                name="confirmPassword"
                                placeholder="Confirm Password"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                className="w-full px-4 py-2 border rounded-md pr-10 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                required
                            />
                            <div
                                className="absolute inset-y-0 right-3 flex items-center cursor-pointer text-gray-500"
                                onClick={() => setShowConfirmPassword((prev) => !prev)}
                            >
                                {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </div>
                        </div>
                        {isOtpStep && (
                            <>
                                <input
                                    type="text"
                                    placeholder="Enter OTP"
                                    value={otp}
                                    onChange={(e) => {
                                        setOtp(e.target.value);
                                        if (emailError) clearEmailError(); // Clear error on input change
                                    }}
                                    className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                                {emailError && (
                                    <p className="text-red-600 text-sm mt-1">
                                        {emailError}
                                    </p>
                                )}
                                {/* type="button": a plain <button> in a form is a submit
                                    button, so Enter in the OTP box "clicked" Resend and
                                    replaced the code while it was being verified. */}
                                <button
                                    type="button"
                                    disabled={resendCooldown > 0 || emailLoading}
                                    onClick={handleResendOtp}
                                    className="text-sm text-blue-600 mt-2 disabled:text-gray-400"
                                >
                                    {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : "Resend OTP"}
                                </button>
                            </>
                        )}
                        <button
                            type="submit"
                            disabled={emailLoading}
                            className="w-full disabled:opacity-60 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-md transition duration-200"
                        >
                            {isOtpStep ? "Verify OTP & Register" : "Send OTP"}
                        </button>

                    </form>
                </div>

                <ToastContainer />
            </div>
            <Footer />
        </>
    );
};

export default NurseRegistration;
