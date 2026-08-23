import React from 'react'
import { motion } from "framer-motion";
import { assets } from '../assets/assets';
import { useNavigate } from 'react-router-dom';
const HospitalLandingPage = () => {
    const navigate = useNavigate()
    return (
        <div className="min-h-screen bg-white text-gray-800 overflow-hidden" >


            <main className="px-8 pt-12 md:px-24">
                <motion.div
                    className="grid md:grid-cols-2 gap-12 items-center"
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                >
                    <div>
                        <h2 className="text-4xl font-extrabold mb-6 leading-tight">
                            Find Skilled Nurses for Every Hospital Need
                        </h2>
                        <p className="text-lg mb-6">
                            Our platform connects hospitals with qualified and verified nurses for shift-based roles, reducing staffing gaps and improving care quality.
                        </p>
                        <button onClick={() => navigate("/dashboard/Add-job")} className="bg-blue-600 text-white px-6 py-3 rounded-xl text-lg">
                            Post a Job
                        </button>
                    </div>
                    <motion.img
                        src={assets.nursebg}
                        alt="Hospital Landing"
                        className="rounded-2xl shadow-xl w-full"
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 1.2 }}
                    />
                </motion.div>

                <section id="features" className="mt-24">
                    <motion.h3
                        className="text-3xl font-semibold mb-8 text-center"
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        transition={{ duration: 0.6 }}
                    >
                        Why Choose NurseConnect?
                    </motion.h3>
                    <motion.div
                        className="grid md:grid-cols-3 gap-8"
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        transition={{ duration: 0.8 }}
                    >
                        <div
                            className="bg-blue-50 p-6 rounded-xl shadow-sm bg-no-repeat bg-cover bg-center h-48"
                            style={{ backgroundImage: `url(${assets.nurseverify})` }}
                        >
                            <h4 className="text-xl text-white font-semibold mb-2">Verified Nurses</h4>
                            <p className='text-white pt-9 w-80 font-bold'>All nurses are verified for credentials, experience, and availability.</p>
                        </div>

                        <div
                            className="bg-blue-50 p-6 rounded-xl shadow-sm bg-no-repeat bg-cover bg-center h-48"
                            style={{ backgroundImage: `url(${assets.nursesecond})` }}
                        >
                            <h4 className="text-xl text-white font-semibold mb-2">Shift Scheduling</h4>
                            <p className='text-white pt-9  w-80 font-bold'>Easily manage and assign nurses to shifts that match their expertise.</p>
                        </div>
                        <div
                            className="bg-blue-50 p-6 rounded-xl shadow-sm bg-no-repeat bg-cover bg-center h-48"
                            style={{ backgroundImage: `url(${assets.nursesupport})` }}
                        >
                            <h4 className="text-xl text-white font-semibold mb-2">24/7 Support</h4>
                            <p className='text-white pt-9  w-80 font-bold'>Our team is always here to assist hospitals in finding the best match.</p>
                        </div>
                    </motion.div>
                </section>

                <section id="about" className="mt-24 text-center">
                    <motion.h3
                        className="text-3xl font-semibold mb-4"
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        transition={{ duration: 0.6 }}
                    >
                        About NurseConnect
                    </motion.h3>
                    <motion.p
                        className="max-w-3xl mx-auto text-lg"
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        transition={{ duration: 0.8 }}
                    >
                        NurseConnect is a modern platform designed to connect hospitals with qualified nurses instantly. Whether it’s short-term needs or long-term care, we simplify hiring.
                    </motion.p>
                </section>

                <section id="contact" className="mt-24 text-center mb-12">
                    <motion.h3
                        className="text-3xl font-semibold mb-4"
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        transition={{ duration: 0.6 }}
                    >
                        Get in Touch
                    </motion.h3>
                    <motion.p
                        className="mb-6"
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        transition={{ duration: 0.8 }}
                    >
                        Contact us at <strong>support@nurseconnect.com</strong>
                    </motion.p>
                    <button className="bg-blue-600 text-white px-6 py-3 rounded-xl text-lg">
                        Contact Now
                    </button>
                </section>

            </main>

        </div>
    )
}

export default HospitalLandingPage