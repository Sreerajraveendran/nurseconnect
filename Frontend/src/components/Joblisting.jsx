import React, { useContext, useEffect, useState } from "react";
import { appContext } from "../context/Appcontext";
import { assets, JobCategories, JobLocations, ExperienceLevels } from "../assets/assets";
import Jobcard from "./Jobcard";
import { usejobdetails } from "../Zustand/zustanditems";
import Loading from "./Loading";


const Joblisting = () => {
  const { jobs, fetchjobs } = usejobdetails();

  const { searchFilter, isSearched, setSearchFilter, } =
    useContext(appContext);
  const [showFilter, setshowFilter] = useState(false);
  const [currentpage, setcurrenntPage] = useState(1);
  const [selectedCategories, setselectedCategories] = useState([]);
  const [selectedLocation, setselectedLocation] = useState([]);
  const [selectedExperience, setSelectedExperience] = useState("");

  const [filteredjobs, setfilteredJobs] = useState(jobs);
  useEffect(() => {
    fetchjobs();
  }, [fetchjobs]);

  const handleCategoryChange = (Category) => {
    setselectedCategories((prev) =>
      prev.includes(Category)
        ? prev.filter((c) => c !== Category)
        : [...prev, Category]
    );
  };
  const handleLocationChange = (location) => {
    setselectedLocation((prev) =>
      prev.includes(location)
        ? prev.filter((c) => c !== location)
        : [...prev, location]
    );
  };


  const isFutureJob = (job) => {
    if (!job.date || !job.startingTime) return false;
    const jobDateTime = new Date(job.date);
    const [hours, minutes] = job.startingTime.split(":").map(Number);
    jobDateTime.setHours(hours, minutes, 0, 0);
    return jobDateTime > new Date();
  };

  useEffect(() => {
    const matchesCategory = (job) =>
      selectedCategories.length === 0 || selectedCategories.includes(job.category);
    const matchesLocation = (job) => {
      const matchesFromCheckbox =
        selectedLocation.length === 0 ||
        selectedLocation.some((loc) =>
          job.location.toLowerCase().includes(loc.toLowerCase())
        );

      const matchesFromSearch =
        searchFilter.location === "" ||
        job.location.toLowerCase().includes(searchFilter.location.toLowerCase());

      return matchesFromCheckbox && matchesFromSearch;
    };

    const matchesTitle = (job) =>
      searchFilter.title === "" ||
      job.title.toLowerCase().includes(searchFilter.title.toLowerCase());
    const matchesSearchLocation = (job) =>
      searchFilter.location === "" ||
      job.location.toLowerCase().includes(searchFilter.location.toLowerCase());
    const matchesExperience = (job) => {
      console.log("job:", job.title, "| job.experience:", job.level, "| selected:", selectedExperience);

      return (
        selectedExperience === "" ||
        job.level === selectedExperience
      );

    };


    const newFilteredjobs = jobs
      .slice()
      .reverse()
      .filter(
        (job) =>
          job.hidden === false &&
          job.blocked === false &&
          isFutureJob(job) &&
          matchesCategory(job) &&
          matchesLocation(job) &&
          matchesTitle(job) &&
          matchesSearchLocation(job) &&
          matchesExperience(job)

      );
    setfilteredJobs(newFilteredjobs);
    setcurrenntPage(1);

  }, [jobs, selectedCategories, selectedLocation, searchFilter, selectedExperience]);
  if (jobs.length === 0) {
    return <Loading />;
  }
  return (
    <div className="container 2xl:px-20 mx-auto flex flex-col lg:flex-row max-lg:space-y-8 py-8">
      <div>
        {isSearched &&
          (searchFilter.title !== "" || searchFilter.location !== "") && (
            <>
              <h3 className="font-medium text-lg px-1">current search</h3>
              <div className="mb-4 text-gray-600">
                {searchFilter.title && (
                  <span className="inline-flex items-center gap-2.5 bg-blue-50 border border-blue-200 px-4 py-1.5 rounded ">
                    {searchFilter.title}{" "}
                    <img
                      className="cursor-pointer"
                      onClick={(e) =>
                        setSearchFilter((prev) => ({ ...prev, title: "" }))
                      }
                      src={assets.cross_icon}
                      alt=""
                    />
                  </span>
                )}
                {searchFilter.location && (
                  <span className="inline-flex ml-2 items-center gap-2.5 bg-red-50 border border-red-200 px-4 py-1.5 rounded ">
                    {searchFilter.location}
                    <img
                      className="cursor-pointer"
                      onClick={(e) =>
                        setSearchFilter((prev) => ({ ...prev, location: "" }))
                      }
                      src={assets.cross_icon}
                      alt=""
                    />
                  </span>
                )}
              </div>
            </>
          )}
        <button
          onClick={(e) => setshowFilter((prev) => !prev)}
          className={`px-4 py-2 rounded-full text-white font-semibold transition-all duration-300 lg:hidden
            ${showFilter ? "bg-red-500 hover:bg-red-600" : "bg-blue-500 hover:bg-blue-600"}`}        >
          {showFilter ? "close" : "filter"}
        </button>
        <div className={`${showFilter ? "" : "max-lg:hidden"} space-y-6 mt-4`}>
          <h4 className="font-semibold text-xl border-b pb-2">Filter by Category</h4>
          <ul className="space-y-3 overflow-y-auto min-h-[20px] max-h-48 pr-2"
          >
            {JobCategories.map((Category, index) => (
              <li key={index} className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  className="w-4 h-4 accent-blue-600"
                  checked={selectedCategories.includes(Category)}
                  onChange={() => handleCategoryChange(Category)}
                />
                <span className="text-gray-700">{Category}</span>
              </li>
            ))}
          </ul>

          <h4 className="font-semibold text-xl border-b pt-6 pb-2">Filter by Location</h4>
          <ul
            className="space-y-3 overflow-y-auto min-h-[20px] max-h-48 pr-2"
          >
            {JobLocations.map((location, index) => (
              <li key={index} className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  className="w-4 h-4 accent-red-500"
                  checked={selectedLocation.includes(location)}
                  onChange={() => handleLocationChange(location)}
                />
                <span className="text-gray-700">{location}</span>
              </li>
            ))}
          </ul>
          <h4 className="font-semibold text-xl border-b pt-6 pb-2">Filter by Experience</h4>
          <ul className="space-y-3">
            {ExperienceLevels.map((level, index) => (
              <li key={index} className="flex items-center space-x-3">
                <input
                  type="radio"
                  name="experience"
                  className="w-4 h-4 accent-green-600"
                  checked={selectedExperience === level.value}
                  onChange={() => setSelectedExperience(level.value)}
                />
                <span className="text-gray-700">{level.label}</span>
              </li>
            ))}
            <li className="flex items-center space-x-3">
              <input
                type="radio"
                name="experience"
                className="w-4 h-4 accent-green-600"
                checked={selectedExperience === ""}
                onChange={() => setSelectedExperience("")}
              />
              <span className="text-gray-700">All</span>
            </li>
          </ul>



        </div>

      </div>
      <section className="w-full lg:w-3/4 text-grey-800 max-lg:px-6 ml-5">
        <h3 className="font-medium text-3xl py-2" id="job-list">
          latest jobs
        </h3>
        <p className="mb-8">get your desried jobs</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredjobs
            .slice((currentpage - 1) * 6, currentpage * 6)
            .map((job, index) => (
              <Jobcard key={index} jobs={job} />
            ))}
        </div>
        {filteredjobs.length > 0 && (
          <div className="flex items-center justify-center space-x-2 mt-10">
            <a>
              <img
                onClick={() => {
                  if (currentpage > 1) {
                    setcurrenntPage(currentpage - 1);
                  }
                }}
                src={assets.left_arrow_icon}
                alt=""
                className="px-3 py-2 bg-gray-200 rounded hover:bg-gray-300 disabled:opacity-50"

              />
            </a>
            {Array.from({ length: Math.ceil(filteredjobs.length / 6) }).map(
              (_, index) => (
                <a href="#job-list" key={index}>
                  <button
                    onClick={() => setcurrenntPage(index + 1)}
                    className={`px-3 py-1 rounded  ${currentpage === index + 1
                      ? "bg-blue-700 text-white"
                      : 'bg-gray-200 hover:bg-gray-300'
                      }`}
                  >
                    {index + 1}
                  </button>
                </a>
              )
            )}
            <a>
              <img
                onClick={() =>
                  setcurrenntPage(
                    Math.min(currentpage + 1, Math.ceil(jobs.length / 6))
                  )
                }
                src={assets.right_arrow_icon}
                alt=""
                className="px-3 py-2 bg-gray-200 rounded hover:bg-gray-300 disabled:opacity-50"
              />
            </a>
          </div>
        )}
      </section>
    </div>
  );
};

export default Joblisting;
