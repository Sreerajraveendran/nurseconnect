import React, { useEffect, useState } from 'react';
import {
    Users,
    Hospital,
    Briefcase,
    CreditCard,
    MessageSquare,

    ChevronLeft,
    ChevronRight,
    ClipboardPlus,
    Shield,
    ShieldCheck,
    HospitalIcon,
    AxeIcon,
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useComplaint } from '../Zustand/zustanditems';

const navItems = [
    { label: 'Manage Nurses', icon: ClipboardPlus, path: '/admin/nurse' },
    { label: 'Manage Users', icon: Users, path: '/admin/users' },
    { label: 'Manage Hospital', icon: HospitalIcon, path: '/admin/hospitals' },
    { label: 'Manage Jobs', icon: Briefcase, path: '/admin/jobs' },
    { label: 'Payments', icon: CreditCard, path: '/admin/payments' },
    { label: 'Certificate', icon: ShieldCheck, path: '/admin/certificate' },
    { label: 'compliants', icon: AxeIcon, path: '/admin/complaints' }
];

export default function AdminSidebar({ isOpen, setIsOpen }) {
    const navigate = useNavigate()
    const { allComplaints, fetchAllComplaints } = useComplaint();
    useEffect(() => {
        fetchAllComplaints();
    }, []);
    console.log(allComplaints)
    const unreadCount = allComplaints?.filter((complaint) => !complaint.read)?.length || 0;

    return (
        <div className="flex h-screen ">
            <aside
                className={`fixed top-16 left-0 h-full bg-white  shadow-sm transition-all duration-300 ${isOpen ? 'w-64' : 'w-20'}`}
            >

                <div className="flex justify-between items-center mb-6">
                    {isOpen && <h2 className="text-xl font-semibold text-gray-800 pt-3 pl-4 cursor-pointer" onClick={() => navigate("/Admin")}>Admin</h2>}
                    <button onClick={() => setIsOpen(!isOpen)} className="text-gray-600 hover:text-black">
                        {isOpen ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
                    </button>
                </div>

                {/* Navigation */}
                <nav className="flex flex-col space-y-3">
                    {navItems.map((item, index) => {
                        const Icon = item.icon;
                        return (
                            <NavLink
                                key={index}
                                to={item.path}
                                className={({ isActive }) =>
                                    `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 hover:bg-blue-600 hover:text-white ${isActive ? "text-blue-800 font-semibold border-l-4 border-blue-600" : ""}`
                                }
                            >
                                <Icon className="w-5 h-5" />
                                {isOpen && (
                                    <span className="flex justify-between w-full items-center">
                                        <span>{item.label}</span>
                                        {item.label === 'compliants' && unreadCount > 0 && (
                                            <span className="ml-2 bg-gradient-to-r from-red-500 to-red-600 text-white text-xs font-bold px-2.5 py-0.5 rounded-full shadow-md">
                                                {unreadCount}
                                            </span>


                                        )}
                                    </span>
                                )}
                            </NavLink>
                        );
                    })}
                </nav>

            </aside>


        </div>
    );
}
