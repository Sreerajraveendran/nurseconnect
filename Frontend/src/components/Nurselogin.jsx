import React, { useContext, useEffect, useState } from "react";
import { Eye, EyeOff, X } from "lucide-react";
import { appContext } from "../context/Appcontext";
import { useNursedata } from "../Zustand/zustanditems";
import { toast, ToastContainer } from 'react-toastify'
import { useNavigate } from "react-router-dom";

const LoginModal = ({ isOpen, onClose }) => {
    const [formData, setFormData] = useState({ email: "", password: "" });
    const [showPassword, setShowPassword] = useState(false);
    const { setIsLoggedIn } = useContext(appContext);
    const nurseLogin = useNursedata((state) => state.nurseLogin)

    useEffect(() => {
        document.body.style.overflow = "hidden";
        return () => (document.body.style.overflow = "unset");
    }, []);

    const navigate = useNavigate()
    if (!isOpen) return null;

    const handleChange = (e) => {
        setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        const { email, password } = formData;
        try {
            const { success, message } = await nurseLogin({ email, password });
            console.log("success", success);
            console.log("message", message);

            if (success) {
                toast.success("Logged in successfully", { theme: "colored", hideProgressBar: true, autoClose: 1500 });

                setTimeout(() => {
                    onClose();
                    setIsLoggedIn(true);
                    navigate("/");
                }, 500);
            } else {
                toast.error(message || "Login failed");
            }
        } catch (error) {
            toast.error(error?.message || "Login failed");
        }
    };


    return (
        <>
            <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
                <div className="bg-white w-full max-w-md p-6 rounded-2xl shadow-xl relative">
                    {/* Close button */}
                    <button
                        onClick={onClose}
                        className="absolute top-3 right-3 text-gray-400 hover:text-gray-700"
                    >
                        <X size={22} />
                    </button>

                    <h2 className="text-2xl font-bold text-center mb-6 text-gray-800">Login</h2>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <input
                            type="email"
                            name="email"
                            placeholder="Email"
                            value={formData.email}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                        />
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
                        <div className="flex space-x-4">
                            <button
                                type="submit"
                                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-md transition duration-200"
                            >
                                Login
                            </button>
                            <button
                                type="button"
                                className="flex-1 border border-gray-300 hover:bg-gray-100 text-gray-700 font-semibold py-2 px-4 rounded-md transition duration-200"
                                onClick={() => setFormData({ email: "", password: "" })}
                            >
                                Cancel
                            </button>
                        </div>
                        <div className="flex justify-center">
                            Don't have an account?
                            <span className="text-blue-600 ml-1 cursor-pointer" onClick={() => {
                                onClose();
                                navigate("/nurse-registration")
                            }}>Sign Up</span>
                        </div>
                    </form>

                </div>

            </div>
            <ToastContainer />
        </>
    );
};

export default LoginModal;
