import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useEmailVerification, usePhoneValidation, useUserdata } from "../store";
import { X, UploadCloud, Eye, EyeOff } from "lucide-react";
import { toast, ToastContainer } from 'react-toastify';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useEffect } from 'react';
import { useContext } from 'react';
import { appContext } from '../context/Appcontext';


const RecruiterRegistration = () => {

    const { setShowRecruiterLogin } = useContext(appContext);
    const navigate = useNavigate()
    const { validatePhone, phoneStatus, loading, error } = usePhoneValidation();
    const { fetchusers, allUsers } = useUserdata();
    const [otp, setOtp] = useState("");
    const [isOtpStep, setIsOtpStep] = useState(false); // Step 1: form, Step 2: OTP input

    useEffect(() => {
        fetchusers()
    }, [fetchusers])
    const [query, setQuery] = useState("")
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        number: "+91",
        password: "",
        confirmPassword: '',
        image: '',
        address: '',
        location: '',
        role: 'user'
    });
    useEffect(() => {
        if (formData.number.trim().length > 3) {
            validatePhone(formData.number);
        }
    }, [formData.number]);

    const [image, setImage] = useState(null);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [suggestions, setSuggestions] = useState([]);
    const [resendCooldown, setResendCooldown] = useState(0);
    const [isLocationFocused, setIsLocationFocused] = useState(false);

    const createUser = useUserdata((state) => state.CreateUser);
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
    const handleChange = (e) => {
        setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };
    const handleImageChange = (e) => {
        const file = e.target.files[0];
        setImage(file);
    };
    const handleSubmit = async (e) => {
        e.preventDefault();

        const { name, number, email, password, confirmPassword, address, location, role } = formData;

        const emailAlreadyExists = allUsers?.some(
            (user) => user.email.toLowerCase() === email.toLowerCase()
        );

        if (emailAlreadyExists) {
            toast.error("Email already exists");
            return;
        }

        if (!name || !number || !email || !password || !confirmPassword || !address || !location) {
            toast.error("Please fill all fields");
            return;
        }

        if (password !== confirmPassword) {
            toast.error("Passwords do not match!");
            return;
        }

        if (!phoneStatus?.valid) {
            toast.error("Invalid phone number");
            return;
        }

        if (!image) {
            toast.error("Please upload a company logo.");
            return;
        }

        // 🛠 FIX: Immediately show OTP box
        setEmail(email);
        setIsOtpStep(true);

        // ✅ Then send OTP
        const sent = await sendCode(email);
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
            const { name, number, email, password, address, location, role } = formData;

            const { success, message } = await createUser({
                name, number, email, password, image, address, location, role
            });

            if (success) {
                toast.success("Account created successfully");
                setIsOtpStep(false);  // <---- RESET OTP step here
                setOtp("");           // Clear OTP input
                setFormData(prev => ({ ...prev, email: "" })); // Optional clear email or disable form

                setTimeout(() => {
                    setShowRecruiterLogin(false);
                    navigate("/dashboard/Add-job");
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


    useEffect(() => {
        if (query?.length < 3) {
            setSuggestions([]);
            return;
        }
        const controller = new AbortController();
        const signal = controller.signal;
        fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
                query
            )}&addressdetails=1&limit=5`,
            { signal }
        )
            .then((res) => res.json())
            .then((data) => {
                setSuggestions(data);
            })
            .catch((e) => {
                if (e.name !== "AbortError") {
                    console.error(e);
                }
            });

        // Cleanup on next query or unmount
        return () => controller.abort();
    }, [query]);
    const handleSelect = (place) => {
        setFormData(prev => ({ ...prev, location: place.display_name }));
        setQuery(place.display_name);
        setSuggestions([]);
    };

    return (
        <>
            <div className="flex justify-center items-center mt-20 mb-10 bg-white">
                <div className="fixed top-0 left-0 right-0 bg-white">
                    <Navbar />
                </div>
                <div className="w-full max-w-md p-8 border border-gray-200 rounded-xl shadow-md min-h-80">
                    <h2 className="text-2xl font-bold text-center mb-6">User Registration</h2>
                    <form onSubmit={isOtpStep ? (e) => { e.preventDefault(); handleVerifyOtp(); } : handleSubmit} className="space-y-4">
                        <input
                            type="text"
                            name="name"
                            placeholder="Name"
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
                                name="number"
                                value={formData.number}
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
                        <textarea
                            type="text"
                            name="address"
                            placeholder="Address"
                            value={formData.address}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                        />
                        <div>
                            <div className="w-full max-w-md mx-auto relative">
                                <input
                                    type="text"
                                    value={query}
                                    placeholder="City"
                                    onChange={(e) => {
                                        setQuery(e.target.value);
                                        setFormData(prev => ({ ...prev, location: e.target.value }))

                                    }}
                                    onFocus={() => setIsLocationFocused(true)}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    required
                                />

                                {isLocationFocused && suggestions.length > 0 && (
                                    <ul className="absolute z-10 w-full bg-white border border-gray-300 rounded-lg max-h-60 overflow-auto mt-1">
                                        {suggestions.map((place) => (
                                            <li
                                                key={place.place_id}
                                                onClick={() => handleSelect(place)}
                                                className="cursor-pointer px-4 py-2 hover:bg-blue-100"
                                            >
                                                {place.display_name}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>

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
                        <div className="flex items-center space-x-4">
                            <label htmlFor="image" className="cursor-pointer flex flex-col items-center justify-center border rounded-md p-4 hover:bg-gray-50">
                                {image ? (
                                    <img src={URL.createObjectURL(image)} alt="Logo Preview" className="w-16 h-16 rounded-full object-cover" />
                                ) : (
                                    <UploadCloud className="w-8 h-8 text-gray-500" />
                                )}
                                <span className="text-sm text-gray-600 mt-2">Upload Image</span>
                                <input type="file" id="image" accept="image/*" onChange={handleImageChange} hidden />
                            </label>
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

export default RecruiterRegistration;
