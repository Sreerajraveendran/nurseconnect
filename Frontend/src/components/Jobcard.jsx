import SafeHtml from "../components/SafeHtml.jsx";
import { BASE_URL } from "../config/env.js";
import React from "react";
import { assets } from "../assets/assets";
import { useNavigate } from "react-router-dom";
import { useNursedata } from "../store";
import { Briefcase, MapPin, Star } from "lucide-react"; // Optional: for better visuals

const Jobcard = ({ jobs }) => {
  const navigate = useNavigate();
  // BASE_URL now comes from src/config/env.js
  return (
    <div className="border border-gray-200 p-6 shadow-md rounded-2xl bg-white hover:shadow-lg transition duration-300">

      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-3">
          <img
            className="h-10 w-10 object-cover rounded-full border"
            src={`${BASE_URL}${jobs.user.image}`}
            alt="Company Icon"
          />
          <h4 className="font-semibold text-lg text-gray-800">{jobs.title}</h4>
        </div>
        <Briefcase className="text-blue-600" />
      </div>


      <div className="flex gap-2 text-sm mb-3 flex-wrap">
        <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full">
          <MapPin className="inline w-4 h-4 mr-1" />
          {jobs.location.length > 10
            ? jobs.location.slice(0, 10) + "..."
            : jobs.location}
        </span>
        <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full">
          <Star className="inline w-4 h-4 mr-1" />
          {jobs.level}
        </span>
      </div>

      <SafeHtml
        as="p"
        className="text-gray-600 text-sm mb-6 leading-snug"
        html={jobs.description.slice(0, 150) + "..."}
      />


      <div className="flex gap-4 text-sm">
        <button
          onClick={() => {
            navigate(`/applyjobs/${jobs._id}`);
            scrollTo(0, 0);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl transition-all duration-200 shadow-sm"
        >
          Apply Now
        </button>
        <button
          onClick={() => {
            navigate(`/applyjobs/${jobs._id}`);
            scrollTo(0, 0);
          }}
          className="border border-blue-600 text-blue-700 hover:bg-blue-50 px-5 py-2 rounded-xl transition-all duration-200"
        >
          See More
        </button>
      </div>
    </div>
  );
};

export default Jobcard;
