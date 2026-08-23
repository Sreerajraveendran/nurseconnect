import SafeHtml from "../components/SafeHtml.jsx";
import { BASE_URL } from "../config/env.js";
import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import { assets } from "../assets/assets";
import kconvert from 'k-convert';
import moment from "moment"
import Jobcard from "../components/Jobcard"
import { usejobdetails } from "../store";
import { MapContainer, TileLayer, Marker, Popup, LayersControl } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import MapUpdater from "../Map/MapUdater";
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { useNursedata } from '../store'
import { ToastContainer, toast } from "react-toastify";
import { useApplicationStore, useNotificationStore } from "../store";
import Footer from "../components/Footer";
import Loading from "../components/Loading";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});
function Applyjobs() {
  const nurse = useNursedata(state => state.Nurse);
  const agreement = useNursedata(state => state.Nurse);

  const { id } = useParams();
  const { jobs, fetchjobs, fetchjobByid, jobFromId } = usejobdetails()
  useEffect(() => {
    if (id) {
      fetchjobByid(id);
    }
  }, [id, fetchjobByid]);
  useEffect(() => {
    fetchjobs();
  }, [fetchjobs])

  const isFutureJob = (job) => {
    if (!job.date || !job.startingTime) return false;
    const jobDateTime = new Date(job.date);
    const [hours, minutes] = job.startingTime.split(":").map(Number);
    jobDateTime.setHours(hours, minutes, 0, 0);
    return jobDateTime > new Date();
  };




  const applyToJob = useApplicationStore(state => state.applyToJob);
  const applyError = useApplicationStore(state => state.applyError);
  const { fechallApplications, applicationData } = useApplicationStore()
  const { allnotifications, getNotifications } = useNotificationStore();

  useEffect(() => {
    const intervalId = setInterval(() => {
      fechallApplications();
    }, 1000);

    return () => clearInterval(intervalId);
  }, [fechallApplications]);
  useEffect(() => {
    const interval = setInterval(() => {
      getNotifications();
    }, 1000);

    return () => clearInterval(interval);
  }, []);


  const experience = () => {
    const experienceMap = {
      "fresher": 0,
      "1-2year": 2,
      "2-4 years": 4,
      "5 & above": 5,
    };

    return experienceMap[nurse.experience] ?? null;
  };
  const level = () => {
    const experienceMap = {
      "fresher": 0,
      "1-2year": 2,
      "2-4 years": 4,
      "5 & above": 5,
    };

    return experienceMap[jobFromId.level] ?? null;
  };

  const nursehandle = async () => {
    // 1. Check if nurse is logged in
    if (!nurse || !nurse.name) {
      toast.error("Please login.", {
        position: "top-right",
        autoClose: 2000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme: "light",
      });
      return;
    }
    if (!nurse?.agreement) {
      toast.error("please accept our agreement", {
        position: "top-right",
        autoClose: 2000,
        hideProgressBar: false,
        theme: "light",
      });
      return; // ← THIS IS NECESSARY
    }
    if (experience() < level()) {
      toast.error("Your experience is too low for this job.", {
        position: "top-right",
        autoClose: 2500,
        hideProgressBar: false,
        theme: "colored",
      });
      return;
    }
    const alreadyApplied = applicationData.some(
      (applicant) =>
        applicant.job._id === jobFromId._id &&
        applicant.nurse._id === nurse._id &&
        applicant.disabled
    );
    if (alreadyApplied) {
      toast.error("You already applied for this job.", {
        position: "top-right",
        autoClose: 2500,
        hideProgressBar: false,
        theme: "colored",
      });
      return;
    }
    const matchDate = allnotifications.some(
      (jobdate) =>
        jobdate.date === jobFromId?.date &&
        jobdate?.notificationdata.nurse._id === nurse._id

    );

    if (matchDate) {
      toast.error(` Job already assigned on ${moment(jobFromId?.date).format("DD/MM/YYYY")}`, {
        position: "top-right",
        autoClose: 2500,
        hideProgressBar: false,
        theme: "colored",
      });

      return;
    }
    try {
      await applyToJob({ nurseId: nurse._id, jobId: jobFromId._id });

      toast.success("Applied successfully!", {
        position: "top-right",
        autoClose: 2000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme: "light",
      });
    } catch (error) {
      toast.error("Failed to apply. " + (error?.message || applyError || ""), {
        position: "top-right",
        autoClose: 2000,
        theme: "light",
      });
    }

  };
  const [loading, setLoading] = useState(true);
  useEffect(() => {

    const timer = setTimeout(() => {
      setLoading(false);
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return <Loading />;
  }

  return (
    <div>
      <div className="fixed top-0 bg-white  left-0 right-0 z-50">
        <Navbar />
      </div>

      <div className=" py-10 px-4 2xl:px-20 container mx-auto">
        <div className="bg-white text-black rounded-xl shadow-md p-6 space-y-10">
          {/* Header */}
          <div className="p-4 max-w-5xl mx-auto">
            <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">
              <div className="flex flex-col md:flex-row gap-6 p-6">
                {/* Left Side: Logo and Employer Info */}
                <div className="flex flex-col items-center md:w-1/3 text-center p-4 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-xl shadow-inner">
                  {jobFromId?.user?.image ? (
                    <div className="relative group">
                      <img
                        src={`${BASE_URL}${jobFromId.user.image}`}
                        alt={`${jobFromId.user.name} logo`}
                        className="w-28 h-28 object-cover rounded-full border-4 border-indigo-300 shadow-md transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute bottom-0 right-0 w-5 h-5 bg-green-400 border-2 border-white rounded-full" title="Verified" />
                    </div>
                  ) : (
                    <div className="w-28 h-28 bg-gray-200 rounded-full flex items-center justify-center text-gray-500 text-lg font-semibold border-2 border-dashed border-gray-400">
                      N/A
                    </div>
                  )}

                  <p className="mt-3 text-xl font-bold text-indigo-800 tracking-tight">
                    {jobFromId?.user?.name}
                  </p>

                  {/* Optional: Employer Role or Tag */}
                  <p className="text-sm text-gray-600 italic mt-1">
                    {jobFromId?.user?.role || "Healthcare Provider"}
                  </p>
                </div>


                {/* Right Side: Job Details */}
                <div className="md:w-2/3 flex flex-col gap-4">
                  <h1 className="text-2xl font-bold text-blue-700">{jobFromId?.title}</h1>

                  {/* Info Tags */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    {[
                      { icon: assets.location_icon, text: jobFromId.location, label: 'Location' },
                      { icon: assets.person_icon, text: jobFromId.level, label: 'Level' },
                      { icon: assets.money_icon, text: `$${kconvert?.convertTo?.(jobFromId.salary)}`, label: 'Salary' },
                      { icon: assets.jobIcon, text: jobFromId.category, label: 'Category' },
                    ].map((item, i) => (
                      <div key={i} className="flex items-center gap-2 text-gray-700">
                        <img src={item.icon} alt={item.label} className="h-5 w-5" />
                        <span>{item.text || 'N/A'}</span>
                      </div>
                    ))}
                  </div>

                  {/* Meta Info */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm mt-4">
                    {[
                      { label: 'Start Time', value: jobFromId?.startingTime },
                      { label: 'End Time', value: jobFromId?.endingTime },
                      { label: 'Date', value: moment(jobFromId?.date).format('DD/MM/YYYY') },
                      { label: 'Preferences', value: jobFromId?.preferences || 'None' },
                    ].map((item, idx) => (
                      <div key={idx}>
                        <h4 className="font-medium text-gray-600">{item.label}</h4>
                        <p className="text-gray-900">{item.value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Apply Button */}
                  <div className="mt-4">
                    <button
                      onClick={nursehandle}
                      className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-6 py-2 rounded-xl shadow hover:opacity-90 transition"
                    >
                      Apply Now
                    </button>
                  </div>

                  {/* Last Updated Timestamp */}
                  {jobFromId.updatedAt && (
                    <p className="text-xs text-gray-500 mt-2">
                      Last updated {moment(jobFromId.updatedAt).fromNow()}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
          {/* Main Content */}
          <div className="flex flex-col lg:flex-row gap-10">
            {/* Left: Job Description */}
            <div className="lg:w-2/3">
              <h2 className="text-xl font-semibold mb-4 text-gray-800">Job Description</h2>
              <SafeHtml className="custom-html prose max-w-none" html={jobFromId.description || ''} />
              <button
                onClick={nursehandle}
                className={`mt-6 rounded-full py-3 px-10 font-bold shadow-lg transform transition
    bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-indigo-700 hover:to-purple-700 text-white`}
              >
                Apply Now
              </button>
            </div>
            {/* Right: Sidebar with Map + More Jobs */}
            <div className="lg:w-1/3 space-y-6">
              <div className="overflow-hidden">
                <h3 className="text-lg font-semibold text-gray-800 mb-2">Job Location</h3>
                <MapContainer
                  center={jobFromId?.coordinates}
                  zoom={13}
                  className="z-0"
                  style={{ height: '500px', width: '100%' }}
                >
                  <MapUpdater position={jobFromId?.coordinates} />
                  <LayersControl position="topright">
                    {/* Base: Street View */}
                    <LayersControl.BaseLayer checked name="Street View">
                      <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution="&copy; OpenStreetMap contributors"
                      />
                    </LayersControl.BaseLayer>
                    <LayersControl.BaseLayer name="Satellite View">
                      <TileLayer
                        url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                        attribution='&copy; Esri, Maxar, Earthstar Geographics'
                      />
                    </LayersControl.BaseLayer>

                    <LayersControl.Overlay name="labels">
                      <TileLayer
                        url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
                        attribution='Labels &copy; <a href="https://www.esri.com/">Esri</a>'
                      />
                    </LayersControl.Overlay>

                  </LayersControl>
                  <Marker position={jobFromId?.coordinates}>
                    <Popup>{jobFromId?.location || 'Job Location'}</Popup>
                  </Marker>
                </MapContainer>
              </div>
            </div>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-3">
              More jobs from {jobFromId.user?.name || "this company"}
            </h3>
            <div className="space-y-4">
              {Array.isArray(jobs) && jobFromId.user?._id &&
                jobs
                  .filter(job => job?.user?._id === jobFromId.user._id.toString() && isFutureJob(job) && jobFromId._id !== job._id)
                  .slice(0, 4)
                  .map(job => <Jobcard key={job._id} jobs={job} />)
              }
            </div>
          </div>
        </div>
        <ToastContainer />
      </div>
      <Footer />
    </div>
  );
}

export default Applyjobs;