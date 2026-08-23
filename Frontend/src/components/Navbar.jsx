import React, { useContext, useState, useEffect } from "react";
import { assets } from "../assets/assets";
import { useNursedata } from "../Zustand/zustanditems";
import { Link, useNavigate } from "react-router-dom";
import { appContext } from "../context/Appcontext";
import { useNotificationStore } from "../Zustand/zustanditems"; // already in your project
import Loading from "./Loading";
import Popup from "./Popup";
import { BASE_URL } from "../../config";
const Navbar = () => {

  const navigate = useNavigate();
  const { fetchNurse } = useNursedata()

  const nurse = useNursedata((state) => state.Nurse);
  useEffect(() => {
    if (nurse?._id) {
      fetchNurse(nurse?._id); // ✅ Pass the ID
    } else {
      console.warn("No user ID available to fetch nurse");
    }
  }, [nurse?.id]);
  const setUser = useNursedata((state) => state.setUser);
  const { allnotifications, getNotifications } = useNotificationStore();
  const logout = useNursedata((state) => state.logout)
  useEffect(() => {
    const interval = setInterval(() => {
      getNotifications();
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const {
    setShowRecruiterLogin,
    setUserLogin,
    setIsLoggedIn,
  } = useContext(appContext);

  const [isOpen, setIsOpen] = useState(false);
  const toggleMenu = () => setIsOpen((prev) => !prev);
  const unreadCount = allnotifications?.filter(
    (msg) =>
      msg.notificationdata?.nurse?._id === nurse?._id && !msg.read
  )?.length || 0;
  const handleLogout = () => {
    logout();
    localStorage.removeItem("nurse-storage");
    setUserLogin(false);
    setIsLoggedIn(false);
    setUser(null);
    setIsOpen(false);
    navigate('/');
  };
  return (
    <div className="shadow mt-1 ">
      <div className="Container px-4 2xl:px-20 mx-auto flex justify-between items-center">
        <Link to="/" className="flex items-center space-x-1 mb-1">
          <div className="w-12 h-12 rounded-full bg-white   flex items-center justify-center">
            <img src={assets.NurseConnect} className="w-7 tada-hover" alt="" />
          </div>
          <span className="font-semibold text-2xl">NurseConnect</span>
        </Link>

        <div className="flex gap-4 max-sm:text-xs relative">
          {nurse ? (
            <>
              {nurse?.blocked &&
                (
                  <Popup />
                )}
              <div className="flex gap-4">
                <button className="text-blue-600 font-semibold py-2 mt-1 px-4 rounded hover:bg-blue-50 transition"
                  onClick={() => navigate("/")}>
                  home
                </button>

                <div className="relative inline-block">
                  <button
                    className="text-blue-600 font-semibold py-2 mt-1 px-4 rounded hover:bg-blue-50 transition"
                    onClick={() => navigate('/nursepay')}
                  >
                    payment
                  </button>

                  {/* Red Dot Badge */}
                  {nurse?.stripeAccountId === undefined && (
                    <span className="absolute top-4 right-3 -mt-1 -mr-1 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
                  )}
                </div>

                <button className="text-blue-600 font-semibold py-2  mt-1 px-4 rounded hover:bg-blue-50 transition"
                  onClick={() => navigate("/appliedjobs")}>
                  applied jobs
                </button>
                <div className="relative mt-2">
                  <img
                    className="w-6 cursor-pointer shake-on-hover"
                    onClick={() => navigate("/notification/messages")}
                    src={assets.notification}
                    alt="notifications"
                  />

                  {unreadCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-600 text-white text-xs px-1.5 py-0.5 rounded-full">
                      {unreadCount}
                    </span>
                  )}
                </div>

              </div>

              <div className="relative">
                <div
                  className="flex items-center gap-2 cursor-pointer mt-2 font-bold uppercase"
                  onClick={toggleMenu}
                >
                  {nurse.name}
                  <img className="w-8 h-8 border rounded-full " src={nurse?.image ? `${BASE_URL}/uploads/${nurse.image}` : assets.profilegif} />

                </div>


                <div
                  className={`absolute top-10 left-1/2 w-48  border border-blue-100 transform -translate-x-1/2 bg-white shadow-lg p-4 rounded transition-all duration-500 ease-in-out z-50
                  ${isOpen ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-10 pointer-events-none"}`}
                >
                  <div className="flex flex-col gap-3 mb-3 px-6 py-4">

                    <button className="text-blue-600 font-semibold py-2 px-4 rounded hover:bg-blue-50 transition"
                      onClick={() => nurse.registered === true ? navigate("/NurseProfile") : navigate("/Nurse-Register")}>
                      Profile
                    </button>

                    <button className="text-blue-600 font-semibold py-2 px-4 rounded hover:bg-blue-50 transition" onClick={() => navigate("/agreement")}>
                      Agreement
                    </button>
                    <button className="text-blue-600 font-semibold py-2 px-4 rounded hover:bg-blue-50 transition" onClick={() => navigate("/about")}>
                      About
                    </button>
                  </div>

                  <button
                    className="block w-full text-center px-2 py-2 text-red-500 hover:bg-gray-100 border-t pt-2"
                    onClick={() => {
                      setUserLogin(false);
                      setIsLoggedIn(false);
                      setUser(null);
                      setIsOpen(false)
                      handleLogout()
                    }}
                  >
                    Logout
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <button onClick={() => navigate('/')} className="text-blue-600 font-semibold py-2 mt-1 px-4 rounded hover:bg-blue-50 transition">Home</button>
              <button onClick={() => navigate("/nurse-registration")} className="text-blue-600 font-semibold py-2 mt-1 px-4 rounded hover:bg-blue-50 transition">
                seek jobs
              </button>

              <button className="text-blue-600 font-semibold py-2 mt-1 px-4 rounded hover:bg-blue-50 transition"
                onClick={() => navigate("/RecruiterRegistration")}>
                Hire Talents
              </button>

              <div className="relative group">
                <button className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-6 py-2 rounded-full shadow hover:brightness-110 transition duration-300">
                  Login →
                </button>

                <div className="absolute right-0 mt-3 w-44 origin-top-right scale-95 opacity-0 group-hover:scale-100 group-hover:opacity-100 transform transition-all duration-300 ease-out bg-white border border-gray-200 rounded-xl shadow-xl z-20">
                  <button
                    className="w-full px-4 py-2 text-left text-blue-600 font-medium hover:bg-blue-50 hover:text-blue-700 rounded-t-xl transition-colors duration-200"
                    onClick={() => setShowRecruiterLogin(true)}
                  >
                    Recruiter
                  </button>
                  <button
                    className="w-full px-4 py-2 text-left text-red-600 font-medium hover:bg-red-50 hover:text-red-700 rounded-b-xl transition-colors duration-200"
                    onClick={() => setUserLogin(true)}
                  >
                    Nurse
                  </button>
                </div>
              </div>


            </>
          )}
        </div>
      </div>

    </div>
  );
};

export default Navbar;
