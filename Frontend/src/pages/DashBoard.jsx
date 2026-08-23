import { BASE_URL } from "../config/env.js";
import React, { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { assets } from '../assets/assets'
import { useUserdata } from '../store'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import Popup from '../components/Popup'
import HospitalLandingPage from '../components/HospitalLandingPage'
const DashBoard = () => {
  const navigate = useNavigate()
  const location = useLocation();
  const showLandingPage = location.pathname === "/dashboard";

  const { fetchUser } = useUserdata()
  const user = useUserdata(state => state.user);
  useEffect(() => {
    if (user?._id) {
      fetchUser(user?._id); // ✅ Pass the ID
    } else {
      console.warn("No user ID available to fetch nurse");
    }
  }, [user?.id]);
  const logout = useUserdata(state => state.logout);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    window.history.pushState(null, '', window.location.href);

    const onPopState = (e) => {
      window.history.pushState(null, '', window.location.href);
    };

    window.addEventListener('popstate', onPopState);

    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, []);
  const handleLogout = () => {
    logout();
    navigate('/');
  };
  // BASE_URL now comes from src/config/env.js

  return (
    <div className='min-h-screen bg-white '>
      {
        user?.block && (
          <Popup />
        )
      }
      <div className="fixed  bg-white top-0 left-0 right-0 z-40">
        <div className='px-5 flex justify-between items-center'>
          <Link to="/dashboard" className="flex items-center space-x-1 mb-1">
            <div className="w-12 h-12 rounded-full bg-white   flex items-center justify-center">
              <img src={assets.NurseConnect} className="w-7 tada-hover" alt="" />
            </div>
            <span className="font-semibold text-2xl">NurseConnect</span>
          </Link>
          <div className="flex items-center gap-3 relative z-50">
            <p className="max-sm:hidden">{user?.name}</p>

            <div className="relative group">
              <img
                className="w-7 h-7 border object-cover rounded-full cursor-pointer"
                src={user?.image ? `${BASE_URL}${user.image}` : assets.company_icon}
                alt="User"
              />

              <div className="absolute right-0  mt-3 w-44 origin-top-right scale-95 opacity-0 group-hover:scale-100 group-hover:opacity-100 transform transition-all duration-300 ease-out bg-white border border-gray-200 rounded-xl shadow-xl z-20">
                <button
                  className="w-full px-4 py-3 text-left text-red-600 bg-white font-medium hover:bg-red-500 hover:text-white rounded-xl transition-colors duration-200"
                  onClick={handleLogout}
                >
                  Logout →
                </button>

              </div>
            </div>
          </div>

        </div>
      </div>
      {showLandingPage && (
        <div
          className={`absolute top-0 mt-5 ${isOpen ? "max-md:ml-72 ml-64" : ""
            } max-md:ml-12 transition-all duration-300`}
        >
          <HospitalLandingPage />
        </div>
      )}


      <div className="flex h-screen overflow-hidden">

        {/* Sidebar */}
        <div className={`bg-white shadow-md border-r py-6 fixed left-0 top-0 bottom-0 z-10 mt-10 transition-all duration-300  max-sm:w-20
         ${isOpen ? "w-64 px-4" : "w-16 px-2"}`}>

          <ul className="flex flex-col space-y-4 text-gray-800">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="absolute -right-3 top-5 bg-white border rounded-full p-1 shadow-md hover:bg-gray-100 transition z-20"
            >
              {isOpen ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
            </button>

            <NavLink
              to="/dashboard/Add-job"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 hover:bg-blue-600 hover:text-white ${isActive ? " text-blue-800 font-semibold border-l-4 border-blue-600" : ""}`
              }
            >
              <img src={assets.add_icon} alt="Add Jobs" className="w-5 h-5" />
              <p className={`${isOpen ? "block" : "hidden"} w-64 max-sm:hidden max-sm:w-16`}>Add Jobs</p>
            </NavLink>

            <NavLink
              to="/dashboard/managejobs"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 hover:bg-blue-600 hover:text-white ${isActive ? " text-blue-800 font-semibold border-l-4 border-blue-600" : ""}`
              }
            >
              <img src={assets.home_icon} alt="Manage Jobs" className="w-5 h-5" />
              <p className={`${isOpen ? "block" : "hidden"} w-64 max-sm:hidden`}>Manage Jobs</p>
            </NavLink>

            <NavLink
              to="/dashboard/Viewapplication"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 hover:bg-blue-600 hover:text-white ${isActive ? " text-blue-800 font-semibold border-l-4 border-blue-600" : ""}`
              }
            >
              <img src={assets.person_tick_icon} alt="View Jobs" className="w-5 h-5" />
              <p className={`${isOpen ? "block" : "hidden"} w-64 max-sm:hidden`}>View Jobs</p>
            </NavLink>
            <NavLink
              to="/dashboard/payment"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 hover:bg-blue-600 hover:text-white ${isActive ? " text-blue-800 font-semibold border-l-4 border-blue-600" : ""}`
              }
            >
              <img src={assets.paymenticon} alt="View Jobs" className="w-5 h-5" />
              <p className={`${isOpen ? "block" : "hidden"} w-64 max-sm:hidden`}>Payment</p>
            </NavLink>
            <NavLink
              to="/dashboard/Attendance"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 hover:bg-blue-600 hover:text-white ${isActive ? " text-blue-800 font-semibold border-l-4 border-blue-600" : ""}`
              }
            >
              <img src={assets.attentance} alt="View Jobs" className="w-5 h-5" />
              <p className={`${isOpen ? "block" : "hidden"} w-64 max-sm:hidden`}>Attendance</p>
            </NavLink>
            <NavLink
              to="/dashboard/PaymentHistory"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 hover:bg-blue-600 hover:text-white ${isActive ? " text-blue-800 font-semibold border-l-4 border-blue-600" : ""}`
              }
            >
              <img src={assets.paymenthistory} alt="View Jobs" className="w-5 h-5" />
              <p className={`${isOpen ? "block" : "hidden"} w-64 max-sm:hidden`} >Payment History</p>
            </NavLink>
            <NavLink
              to="/dashboard/UserProfile"
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 hover:bg-blue-600 hover:text-white ${isActive ? " text-blue-800 font-semibold border-l-4 border-blue-600" : ""}`
              }
            >
              <img src={assets.userprofile} alt="View Jobs" className="w-5 h-5" />
              <p className={`${isOpen ? "block" : "hidden"} w-64 max-sm:hidden`} >Profile</p>
            </NavLink>
          </ul>
        </div>

        <div className={`flex-1 transition-all duration-300 overflow-y-auto h-screen bg-white p-3 max-sm:ml-16
  ${isOpen ? "ml-64" : "ml-16"}`}>
          <Outlet />

        </div>

      </div>





    </div>
  )
}

export default DashBoard