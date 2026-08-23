import React, { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import AdminSidebar from '../components/AdminSidebar';
import StatsCards from '../components/StatsCards';
import { assets, jobs } from '../assets/assets';
import JobsChart from '../components/JobChart';
import { usejobdetails, useNursedata, useUserdata } from '../Zustand/zustanditems';
import NurseStatsGraph from '../components/NurseStatsGraph';
import JobCountLineChart from '../components/JobCountLineChart';
const Admin = () => {
    const { jobs, fetchjobs } = usejobdetails();

    useEffect(() => {
        fetchjobs()
    }, [fetchjobs])
    const location = useLocation();
    const isDashboard = location.pathname === '/Admin'; // adjust if you use exact match
    const { nursecount, totalNurses } = useNursedata()
    const { usercount, totalusers, } = useUserdata()
    const { hospitalcount, totalhospitals } = useUserdata()

    useEffect(() => {
        usercount(), nursecount(), hospitalcount()

    }, [usercount, nursecount, hospitalcount])
    const [sidebarOpen, setSidebarOpen] = useState(true); // track sidebar open state

    return (
        <>
            <div className="fixed top-0 left-0 right-0 h-16 bg-white shadow z-50 flex items-center px-6">
                <Link to="/Admin" className="flex items-center space-x-2">
                    <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                        <img src={assets.NurseConnect} className="w-6 tada-hover" alt="NurseConnect Logo" />
                    </div>
                    <span className="font-bold text-xl text-black">NurseConnect</span>
                </Link>
            </div>
            <div className="flex min-h-screenn top-0">

                {/* Sidebar */}
                <AdminSidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />

                {/* Main Content with dynamic left margin */}
                <div
                    className={`flex-1 flex flex-col transition-all duration-300 ${sidebarOpen ? 'ml-64' : 'ml-20'
                        }`}
                >
                    {/* Show stats only on /admin */}
                    {isDashboard && (
                        <div className="p-4 bg-white shadow-sm mt-16">
                            <StatsCards nursesCount={totalNurses} hospitalsCount={totalhospitals} usersCount={totalusers} />
                            <JobsChart jobs={jobs} />
                            <NurseStatsGraph
                                nurseCount={totalNurses}
                                hospitalCount={totalhospitals}
                                userCount={totalusers} />
                            <JobCountLineChart />
                        </div>
                    )}

                    {/* Nested routes */}
                    <main className="flex-1 overflow-y-auto p-4 bg-gray-100 mt-16">
                        <Outlet />
                    </main>
                </div>
            </div>
        </>
    );
};

export default Admin;
