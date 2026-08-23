import { Link, useNavigate } from "react-router-dom";
import { Facebook, Instagram, Linkedin, Twitter } from "lucide-react";
import { assets } from "../assets/assets";
import { useEffect, useState } from "react";

const Footer = () => {
    const currentYear = new Date().getFullYear();
    const navigate = useNavigate()
    const [scrollPosition, setScrollPosition] = useState(0);

    // Handle scroll position
    const handleScroll = () => {
        setScrollPosition(window.scrollY);
    };

    useEffect(() => {
        window.addEventListener("scroll", handleScroll);
        return () => {
            window.removeEventListener("scroll", handleScroll);
        };
    }, []);
    return (
        <footer className="bg-gradient-to-r from-blue-600 to-blue-500 text-white pt-16 pb-8">
            <div className="max-w-7xl mx-auto px-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-12 mb-12">
                    {/* Logo & Social Media */}
                    <div className="flex flex-col items-center sm:items-start">
                        <Link to="/" className="flex items-center space-x-3 mb-6">
                            <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center">
                                <img src={assets.NurseConnect} className="w-8 tadSa-hover" alt="" />
                            </div>
                            <span className="font-semibold text-2xl" navigate={'/'}>NurseConnect</span>
                        </Link>
                        <p className="text-lg text-white opacity-80 mb-6 text-center sm:text-left">
                            Connecting skilled nurses with hospitals in need, one shift at a time.
                        </p>
                        <div className="flex space-x-6">
                            <a href="#" className="hover:text-blue-300 transition-colors">
                                <Facebook size={24} />
                            </a>
                            <a href="#" className="hover:text-blue-300 transition-colors">
                                <Twitter size={24} />
                            </a>
                            <a href="#" className="hover:text-blue-300 transition-colors">
                                <Instagram size={24} />
                            </a>
                            <a href="#" className="hover:text-blue-300 transition-colors">
                                <Linkedin size={24} />
                            </a>
                        </div>
                    </div>

                    {/* For Nurses Links */}
                    <div>
                        <h3 className="font-semibold text-xl mb-4 text-blue-100">For Nurses</h3>
                        <ul className="space-y-3">
                            <li>
                                <Link to="/nurse-registration" className="hover:text-blue-300 transition-colors">
                                    Sign Up
                                </Link>
                            </li>
                            <li>
                                <Link to="/login" className="hover:text-blue-300 transition-colors">
                                    Login
                                </Link>
                            </li>
                            <li>
                                <Link to="/" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="hover:text-blue-300 transition-colors">
                                    Find Shifts
                                </Link>
                            </li>
                            <li>
                                <Link to="/" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="hover:text-blue-300 transition-colors">
                                    Resources
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* For Hospitals Links */}
                    <div>
                        <h3 className="font-semibold text-xl mb-4 text-blue-100">For Hospitals</h3>
                        <ul className="space-y-3">
                            <li>
                                <Link to="/register" className="hover:text-blue-300 transition-colors">
                                    Sign Up
                                </Link>
                            </li>
                            <li>
                                <Link to="/RecruiterRegistration" className="hover:text-blue-300 transition-colors">
                                    Login
                                </Link>
                            </li>
                            <li>
                                <Link to="/" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="hover:text-blue-300 transition-colors">
                                    Find Nurses
                                </Link>
                            </li>
                            <li>
                                <Link to="/" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="hover:text-blue-300 transition-colors">
                                    Resources
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Company Links */}
                    <div>
                        <h3 className="font-semibold text-xl mb-4 text-blue-100">Company</h3>
                        <ul className="space-y-3">
                            <li>
                                <Link to="/about" className="hover:text-blue-300 transition-colors">
                                    About Us
                                </Link>
                            </li>
                            <li>
                                <Link to="/about" className="hover:text-blue-300 transition-colors">
                                    Contact
                                </Link>
                            </li>
                            <li>
                                <Link to="/agreement" className="hover:text-blue-300 transition-colors">
                                    Agreement
                                </Link>
                            </li>

                        </ul>
                    </div>
                </div>

                {/* Footer Bottom */}
                <div className="border-t border-blue-400 pt-6 text-center text-sm text-blue-200">
                    <p>© {currentYear} NurseConnect. All rights reserved.</p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
