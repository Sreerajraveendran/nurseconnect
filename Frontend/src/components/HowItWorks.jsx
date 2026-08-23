import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";

const steps = [
    {
        title: "Create an Account",
        description: "Sign up as a nurse or hospital administrator with your credentials and basic information.",
        forNurse: "Complete your professional profile with licensing info, experience, and specialties.",
        forHospital: "Set up your hospital profile with location, departments, and staffing requirements."
    },
    {
        title: "Set Availability & Requirements",
        description: "Tailor your preferences to find exactly what you need.",
        forNurse: "Mark your available dates, preferred shifts, and location preferences.",
        forHospital: "Post shifts with required specialties, hours, and compensation."
    },
    {
        title: "Find Perfect Matches",
        description: "Our smart system matches nurses with hospital needs.",
        forNurse: "Browse and apply for shifts that match your skills and preferences.",
        forHospital: "Review applications or auto-match based on your requirements."
    },
    {
        title: "Complete Shifts & Get Paid",
        description: "Work, verify, and get paid — all on one platform.",
        forNurse: "Work your shift, get verified, and receive secure payments.",
        forHospital: "Verify shifts and handle payments effortlessly."
    }
];

const HowItWorks = () => {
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
        <section className="bg-white py-16 px-4 relative">
            <div className="max-w-5xl mx-auto text-center">
                <span className="text-sm font-semibold bg-blue-100 text-blue-600 px-4 py-1 rounded-full">
                    Simple Process
                </span>
                <h2 className="text-4xl font-bold mt-4 text-gray-800">How NurseConnect Works</h2>
                <p className="text-gray-600 mt-2 max-w-2xl mx-auto">
                    Connecting nurses and hospitals made simple. Here’s how our platform supports both sides of the shift.
                </p>
            </div>

            <div className="mt-16 space-y-12 relative">
                {/* Scroll Line */}
                <div
                    className="scroll-line absolute top-0 left-1/2 transform -translate-x-1/2 bg-blue-600"
                    style={{
                        height: `${(scrollPosition / document.documentElement.scrollHeight) * 100}%`,
                        transition: "height 0.3s ease-in-out",
                    }}
                ></div>

                {steps.map((step, index) => (
                    <motion.div
                        key={index}
                        className="bg-gray-50 border border-gray-200 rounded-2xl p-6 shadow-sm max-w-4xl mx-auto"
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: index * 0.2 }}
                        viewport={{ once: false, amount: 0.3 }}
                    >
                        <div className="flex flex-col gap-2 mb-4 text-center">
                            <h3 className="text-xl font-semibold text-blue-600">
                                {index + 1}. {step.title}
                            </h3>
                            <p className="text-gray-700">{step.description}</p>
                        </div>
                        <div className="flex flex-col md:flex-row gap-4 mt-4">
                            <div className="bg-blue-50 rounded-lg p-4 flex-1">
                                <h4 className="text-blue-600 font-medium mb-1">For Nurses</h4>
                                <p className="text-sm text-gray-700">{step.forNurse}</p>
                            </div>
                            <div className="bg-red-50 rounded-lg p-4 flex-1">
                                <h4 className="text-red-600 font-medium mb-1">For Hospitals</h4>
                                <p className="text-sm text-gray-700">{step.forHospital}</p>
                            </div>
                        </div>
                    </motion.div>
                ))}
            </div>

            <div className="text-center mt-16">
                <Link to="/" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.97 }}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-full text-lg font-medium transition"
                    >
                        Get Started Today →
                    </motion.button>
                </Link>
            </div>
        </section>
    );
};

export default HowItWorks;
