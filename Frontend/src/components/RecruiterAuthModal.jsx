import React, { useContext, useState, useEffect } from "react";
import { X, Eye, EyeOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { appContext } from "../context/Appcontext";
import { useUserdata } from "../Zustand/zustanditems";
import { toast, ToastContainer } from "react-toastify";
import 'react-toastify/dist/ReactToastify.css';

const RecruiterAuthModal = () => {
    const { setShowRecruiterLogin } = useContext(appContext);
    const navigate = useNavigate();
    const [showPassword, setShowPassword] = useState(false);
    const [loginType, setLoginType] = useState("user"); // "user" or "hospital"

    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });

    const findUser = useUserdata((state) => state.findUser);
    const findHospital = useUserdata((state) => state.findHospital); // You need to define this

    useEffect(() => {
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = "unset";
        };
    }, []);

    const handleChange = (e) => {
        setFormData((prev) => ({
            ...prev,
            [e.target.name]: e.target.value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const { email, password } = formData;

        const { success, message } =
            await findUser({ email, password, role: loginType }); // ✅ pass role

        if (success) {
            toast.success(`${loginType === "user" ? "User" : "Hospital"} logged in successfully`, {
                autoClose: 2000,
            });
            setTimeout(() => {
                setShowRecruiterLogin(false);
                navigate(loginType === "user" ? "/dashboard" : "/dashboard");
            }, 2000);
        } else {
            toast.error(message || "Login failed");
        }
    };
    return (
        <>
            <ToastContainer
                position="top-right"
                autoClose={3000}
                newestOnTop
                closeOnClick
                pauseOnHover
                draggable
                theme="light"
                toastClassName="z-[1000]"
            />
            <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
                <div className="bg-white w-full max-w-md p-6 rounded-2xl shadow-2xl relative">
                    <button
                        onClick={() => setShowRecruiterLogin(false)}
                        className="absolute top-3 right-3 text-gray-400 hover:text-gray-700"
                    >
                        <X size={22} />
                    </button>

                    <div className="flex justify-center mb-6">
                        <div className="bg-gray-200 rounded-full p-1 flex w-[220px] relative">
                            <div
                                className={`absolute top-0 left-0 w-[110px] h-9 rounded-full bg-blue-600 transition-all duration-300 ${loginType === "hospital" ? "translate-x-full" : ""
                                    }`}
                            ></div>
                            <button
                                onClick={() => setLoginType("user")}
                                className={`w-1/2 text-sm z-10 rounded-full py-1 font-medium transition-colors duration-300 ${loginType === "user" ? "text-white" : "text-gray-600"
                                    }`}
                            >
                                User Login
                            </button>
                            <button
                                onClick={() => setLoginType("hospital")}
                                className={`w-1/2 text-sm z-10 rounded-full py-1 font-medium transition-colors duration-300 ${loginType === "hospital" ? "text-white" : "text-gray-600"
                                    }`}
                            >
                                Hospital Login
                            </button>
                        </div>
                    </div>


                    <h2 className="text-xl font-bold text-center mb-6 text-gray-800">
                        {loginType === "user" ? "User Login" : "Hospital Login"}
                    </h2>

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

                        <button
                            type="submit"
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-md transition duration-200"
                        >
                            Login
                        </button>
                    </form>
                    {loginType !== "user" && (
                        <div className="flex justify-center mt-10">

                        </div>
                    )}
                    {loginType === "user" && (
                        <div className="flex justify-center mt-4">
                            Don't have an account?
                            <span
                                className="text-blue-600 ml-1 cursor-pointer"
                                onClick={() => {
                                    setShowRecruiterLogin(false);
                                    navigate("/RecruiterRegistration");
                                }}
                            >
                                Sign Up
                            </span>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default RecruiterAuthModal;
