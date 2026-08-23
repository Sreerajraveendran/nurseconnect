import React, { useContext, useRef, useState } from "react";
import { assets } from "../assets/assets";
import { appContext } from "../context/Appcontext";

const Hero = () => {
  const { searchFilter, setSearchFilter, setisSearched } =
    useContext(appContext);
  const titleRef = useRef(null);
  const locationRef = useRef(null);
  const onSearch = () => {
    setSearchFilter({
      title: titleRef.current.value,
      location: locationRef.current.value,

    });
    titleRef.current.value = "";
    locationRef.current.value = ""
    setisSearched(true);
    console.log(searchFilter);
  };

  return (
    <div className="container mx-auto px-4 2xl:px-20 my-10 ">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-blue-500 to-blue-900 text-white py-16 px-2 text-center rounded-2xl shadow-lg relative overflow-hidden h-96 mt-24">
        <h3 className="text-3xl md:text-4xl font-bold mb-3">
          Over 10,000+ Jobs to Explore
        </h3>
        <p className="text-sm md:text-base font-light mb-8 max-w-2xl mx-auto px-4">
          Your Next Big Career Move Starts Right Here – Explore the Best Job
          Opportunities and Take the First Step Toward Your Future!
        </p>

        {/* Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-white rounded-full px-6 py-3 shadow-md w-full max-w-screen-lg mx-auto text-black font-medium mt-14">
          {/* Title input */}
          <div className="flex items-center gap-1 flex-1 sm:w-14">
            <img src={assets.search_icon} className="w-5 h-5" alt="search" />
            <input
              ref={titleRef}
              type="text"
              placeholder="Job title, keywords"
              className="flex-1 outline-none text-lg rounded"
            />
          </div>

          {/* Location input */}
          <div className="flex items-center gap-2 flex-1 sm:w-14">
            <img src={assets.location_icon} className="w-5 h-5" alt="location" />
            <input
              ref={locationRef}
              type="text"
              placeholder="Location"
              className="flex-1 outline-none text-lg rounded"
            />
          </div>

          {/* Search Button */}
          <div className="flex justify-center sm:justify-end  w-full sm:w-auto">
            <button
              onClick={onSearch}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-full transition duration-200 shadow w-full sm:w-auto"
            >
              Search
            </button>
          </div>
        </div>

      </div>


    </div>
  );
};

export default Hero;
