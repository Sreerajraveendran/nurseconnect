import React, { createContext, useEffect, useState } from "react";
import { jobsData } from "../assets/assets";

export const appContext = createContext();
export const AppContextProvider = (props) => {
  const [searchFilter, setSearchFilter] = useState({
    title: "",
    location: "",
  });
  const [isSearched, setisSearched] = useState(false);
  const [jobs, setjobs] = useState([]);
  const [showRecruiterLogin, setShowRecruiterLogin] = useState(false)
  const [userLogin, setUserLogin] = useState(false)
  const [name, setname] = useState('')
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const fetchJobs = async () => {
    setjobs(jobsData);
  };
  const value = {
    searchFilter,
    setSearchFilter,
    isSearched,
    setisSearched,
    jobs,
    setjobs,
    showRecruiterLogin,
    setShowRecruiterLogin,
    userLogin,
    setUserLogin,
    name, setname,
    isLoggedIn, setIsLoggedIn
  };
  useEffect(() => {
    fetchJobs();
  }, []);
  return (
    <appContext.Provider value={value}>{props.children}</appContext.Provider>
  );
};
