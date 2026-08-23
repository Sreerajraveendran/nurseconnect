import { NavLink, Outlet } from "react-router-dom";
import Navbar from "../components/Navbar";
import { assets } from "../assets/assets";

const Notification = () => {
    return (
        <div className="flex flex-col h-screen overflow-hidden">
            {/* Fixed Navbar at top */}
            <div className="fixed top-0 left-0 right-0 z-50">
                <Navbar />
            </div>

            <div className="flex flex-1 pt-[72px] h-full">
                <div className="w-16 sm:w-64 h-full bg-white shadow-md border-r px-2 sm:px-4 py-6 fixed top-[72px] left-0 z-40 overflow-y-auto">
                    <h3 className="text-xl font-semibold text-gray-800 mb-6 hidden sm:block">Notification Panel</h3>
                    <ul className="flex flex-col space-y-4 text-gray-800">
                        <NavLink
                            to="messages"
                            className={({ isActive }) =>
                                `flex items-center justify-center sm:justify-start px-2 sm:px-4 py-3 rounded-lg transition-all duration-200
                ${isActive
                                    ? "text-blue-800 font-semibold border-l-4 border-blue-600"
                                    : "hover:bg-blue-600 hover:text-white"}`
                            }
                        >
                            <img src={assets.msgIcon} className="w-5 h-5 flex-shrink-0" alt="" />
                            <span className="ml-3 sm:inline hidden whitespace-nowrap">Messages</span>
                        </NavLink>

                        <NavLink
                            to="complaints"
                            className={({ isActive }) =>
                                `flex items-center justify-center sm:justify-start px-2 sm:px-4 py-3 rounded-lg transition-all duration-200
                ${isActive
                                    ? "text-blue-800 font-semibold border-l-4 border-blue-600"
                                    : "hover:bg-blue-600 hover:text-white"}`
                            }
                        >
                            <img src={assets.complaint} className="w-5 h-5 flex-shrink-0" alt="" />
                            <span className="ml-3 sm:inline hidden whitespace-nowrap">Complaints</span>
                        </NavLink>

                        <NavLink
                            to="certificate"
                            className={({ isActive }) =>
                                `flex items-center justify-center sm:justify-start px-2 sm:px-4 py-3 rounded-lg transition-all duration-200
                ${isActive
                                    ? "text-blue-800 font-semibold border-l-4 border-blue-600"
                                    : "hover:bg-blue-600 hover:text-white"}`
                            }
                        >
                            <img src={assets.certificate_icon} className="w-5 h-5 flex-shrink-0" alt="" />
                            <span className="ml-3 sm:inline hidden whitespace-nowrap">Apply for Certificate</span>
                        </NavLink>
                    </ul>
                </div>


                <main className="max-sm:ml-12 ml-64 w-full h-full overflow-y-auto p-4 bg-gray-100">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default Notification;
