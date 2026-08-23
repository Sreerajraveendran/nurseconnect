import React from 'react';
import { motion } from 'framer-motion';
import { assets } from '../assets/assets'; // Adjust if path differs

const About = () => {
    return (
        <div className="bg-white min-h-screen text-gray-800">
            <div className="max-w-7xl mx-auto px-6 md:px-20 py-16">

                {/* Page Heading */}
                <motion.h1
                    className="text-4xl md:text-5xl font-extrabold text-center mb-12 text-blue-700"
                    initial={{ opacity: 0, y: -40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                >
                    About NurseConnect
                </motion.h1>

                {/* Mission Section */}
                <motion.div
                    className="grid md:grid-cols-2 gap-12 items-center mb-20"
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    transition={{ duration: 0.8 }}
                >
                    <img
                        src={assets.nurseconnectbg}
                        alt="NurseConnect Mission"
                        className="rounded-2xl shadow-lg"
                    />
                    <div>
                        <h2 className="text-2xl font-bold mb-4 text-blue-600">Our Mission</h2>
                        <p className="text-lg leading-relaxed">
                            NurseConnect was created to bridge the critical gap between healthcare institutions and qualified nursing professionals.
                            Our mission is to simplify the staffing process for hospitals while empowering nurses to find flexible, shift-based opportunities tailored to their preferences.
                        </p>
                    </div>
                </motion.div>

                {/* Values Section */}
                <motion.div
                    className="text-center mb-20"
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    transition={{ duration: 0.8 }}
                >
                    <h2 className="text-2xl font-bold mb-6 text-blue-600">What We Stand For</h2>
                    <div className="grid md:grid-cols-3 gap-10">
                        <div className="bg-blue-50 p-6 rounded-xl shadow-sm">
                            <h4 className="text-xl font-semibold mb-2">Trust & Verification</h4>
                            <p>All nurses are thoroughly verified for licenses, credentials, and experience.</p>
                        </div>
                        <div className="bg-blue-50 p-6 rounded-xl shadow-sm">
                            <h4 className="text-xl font-semibold mb-2">Flexibility</h4>
                            <p>We support dynamic scheduling, allowing nurses to pick shifts that match their availability.</p>
                        </div>
                        <div className="bg-blue-50 p-6 rounded-xl shadow-sm">
                            <h4 className="text-xl font-semibold mb-2">Support</h4>
                            <p>Hospitals and nurses receive continuous support from our dedicated team 24/7.</p>
                        </div>
                    </div>
                </motion.div>

                {/* Call to Action */}
                <motion.div
                    className="bg-blue-100 p-10 rounded-2xl text-center"
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    transition={{ duration: 0.8 }}
                >
                    <h3 className="text-3xl font-bold mb-4 text-blue-700">Join the Future of Healthcare Staffing</h3>
                    <p className="text-lg mb-6">
                        Whether you're a nurse looking for opportunities or a hospital in need of skilled staff, NurseConnect is your trusted partner.
                    </p>
                    <button className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl text-lg transition duration-300">
                        Get Started
                    </button>
                </motion.div>

            </div>
        </div>
    );
};

export default About;
