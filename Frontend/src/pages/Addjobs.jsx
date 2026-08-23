import React, { useEffect, useRef, useState } from 'react'
import Quill from 'quill'
import { JobCategories, JobLocations } from '../assets/assets'
import { usejobdetails, useUserdata } from '../Zustand/zustanditems'
import { ToastContainer, toast } from 'react-toastify'
import { motion } from 'framer-motion'

const Addjobs = () => {
  const user = useUserdata(state => state.user)
  const [title, setTitle] = useState('')
  const [location, setLocation] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [level, setLevel] = useState('')
  const [salary, setSalary] = useState()
  const [date, setDate] = useState('')
  const [startingTime, setStartingtime] = useState('')
  const [endingTime, setEndingtime] = useState('')
  const [preferences, setPreferences] = useState('')
  const [customCategory, setCustomCategory] = useState('');
  const [query, setQuery] = useState("");          // user input
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);

  const editorRef = useRef(null)
  const quillRef = useRef(null)
  const createjob = usejobdetails(state => state.createjob)


  useEffect(() => {
    if (query.length < 3) {
      setSuggestions([]);
      return;
    }

    const controller = new AbortController();
    const signal = controller.signal;

    // Fetch place suggestions from Nominatim API
    fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        query
      )}&addressdetails=1&limit=5`,
      { signal }
    )
      .then((res) => res.json())
      .then((data) => {
        setSuggestions(data);
      })
      .catch((e) => {
        if (e.name !== "AbortError") {
          console.error(e);
        }
      });

    // Cleanup on next query or unmount
    return () => controller.abort();
  }, [query]);

  // When user selects a suggestion
  const handleSelect = (place) => {
    setLocation(place.display_name);
    setQuery(place.display_name);
    setLatitude(parseFloat(place.lat));     // Store latitude
    setLongitude(parseFloat(place.lon));
    setSuggestions([]);
  };

  useEffect(() => {
    if (user) {
      console.log("User data on Add-job page:", user)
    } else {
      console.log("No user data found")
    }
  }, [user])

  useEffect(() => {
    if (!quillRef.current && editorRef.current) {
      quillRef.current = new Quill(editorRef.current, {
        theme: 'snow'
      })
      quillRef.current.on('text-change', () => {
        setDescription(quillRef.current.root.innerHTML)
      })
    }
  }, [])
  function resetForm() {
    setTitle('');
    setLocation('');
    setCategory('');
    setDescription('');
    setLevel('');
    setSalary('');
    setDate('');
    setStartingtime('');
    setEndingtime('');
    setPreferences('');
    setQuery('')
    setSuggestions('')
    setShowDropdown('')
    setSearchTerm('')
    // Also clear the Quill editor content
    if (quillRef.current) {
      quillRef.current.root.innerHTML = '';
    }
  }
  useEffect(() => {
    if (user?.role === 'hospital' && user.address) {
      // Fetch lat/lon for hospital address
      fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(user.address)}&limit=1`)
        .then((res) => res.json())
        .then((data) => {
          if (data && data.length > 0) {
            setLatitude(parseFloat(data[0].lat));
            setLongitude(parseFloat(data[0].lon));
          } else {
            console.warn("No coordinates found for hospital address");
          }
        })
        .catch((err) => console.error("Error fetching coordinates for hospital:", err));
    }
  }, [user]);

  async function handleSubmit(e) {
    e.preventDefault()
    const finalLocation = user?.role === 'hospital' ? user?.address : location;

    console.log("All Fields Debug:", {
      title,
      location: finalLocation,
      category,
      level,
      salary,
      description,
      user,
      date,
      startingTime,
      endingTime,
      preferences,
      cleanedDescription: description.replace(/<(.|\n)*?>/g, '').trim()
    })
    if (startingTime === endingTime) {
      toast.error("please change the time.", {
        position: "top-right",
        autoClose: 2000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme: "light",
      })
      return
    }
    if (
      !title.trim() ||
      !finalLocation.trim() ||
      !category.trim() ||
      !level.trim() ||
      !date.trim() ||
      !startingTime.trim() ||
      !endingTime.trim() ||
      !description.replace(/<(.|\n)*?>/g, '').trim() ||
      isNaN(Number(salary)) || Number(salary) <= 0
    ) {
      toast.error("Please fill out all fields.", {
        position: "top-right",
        autoClose: 2000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme: "light",
      })
      return
    }

    const jobdetails = {
      title,
      location: finalLocation,
      category: category === "others" ? customCategory : category,
      level,
      salary,
      description,
      user,
      date,
      startingTime,
      endingTime,
      preferences,
      coordinates: [latitude, longitude]
    };


    const { success, message } = await createjob(jobdetails)
    if (success) {
      toast("Successfully created job", {
        position: "top-right",
        size: "small",
        autoClose: 2000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme: "light",
      })
      resetForm();
    } else {
      toast.error(message || "Something went wrong. Please try again.", {
        position: "top-right",
        autoClose: 2000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme: "light",
      })
    }
  }
  const filteredCategories = JobCategories.filter((cat) =>
    cat.toLowerCase().includes(searchTerm.toLowerCase())
  );
  return (
    <motion.form
      className="container p-6 mt-7 bg-white shadow-lg rounded-xl w-full  mx-auto"
      onSubmit={handleSubmit}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className="space-y-6">

        <div className="w-full">
          <p className="text-lg font-semibold text-gray-800">Job Title</p>
          <motion.input
            type="text"
            className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter job title"
            onChange={e => setTitle(e.target.value)}
            value={title}
            required

          />
        </div>


        <div className="w-full">
          <p className="text-lg font-semibold text-gray-800">Job Description</p>
          <div ref={editorRef} required className="h-48 rounded-lg border-2 border-gray-300 focus:outline-none"></div>
        </div>


        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div>
            <div className="relative">
              <p className="text-lg font-semibold text-gray-800 mb-1">Job Category</p>

              {/* Search Input */}
              <input
                type="text"
                placeholder="Search or select a category"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setShowDropdown(true);
                }}
                onFocus={() => setShowDropdown(true)}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              {/* Dropdown */}
              {showDropdown && (
                <ul className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow max-h-40 overflow-y-auto">
                  {filteredCategories.map((cat, index) => (
                    <li
                      key={index}
                      onClick={() => {
                        setCategory(cat);
                        setSearchTerm(cat);
                        setShowDropdown(false);
                      }}
                      className="px-4 py-2 hover:bg-blue-100 cursor-pointer"
                    >
                      {cat}
                    </li>
                  ))}

                  {/* 'Others' Option */}
                  <li
                    onClick={() => {
                      setCategory("others");
                      setSearchTerm("others");
                      setShowDropdown(false);
                    }}
                    className="px-4 py-2 hover:bg-blue-100 cursor-pointer text-red-600 font-medium"
                  >
                    Others
                  </li>
                </ul>
              )}

              {/* Custom Category Input */}
              {category === "others" && (
                <input
                  type="text"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Enter custom category"
                  className="mt-2 w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              )}
            </div>

          </div>

          <div>
            <p className="text-lg font-semibold text-gray-800">Job Location</p>
            <div className="w-full max-w-md mx-auto relative">
              <input
                type="text"
                value={user?.role === 'hospital' ? user?.address : query}
                placeholder="Search location"
                onChange={(e) => {
                  if (user?.role !== 'hospital') {
                    setQuery(e.target.value);
                    setLocation("");
                  }
                }}
                disabled={user?.role === 'hospital'} // disable input if hospital
                className={`w-full px-4 py-2 border-2 rounded-lg focus:outline-none focus:ring-2 ${user?.role === 'hospital'
                  ? 'bg-gray-100 text-gray-500 cursor-not-allowed border-gray-200'
                  : 'border-gray-300 focus:ring-blue-500'
                  }`}
                required
              />

              {/* Show suggestions only if not hospital */}
              {user?.role !== 'hospital' && suggestions.length > 0 && (
                <ul className="absolute z-10 w-full bg-white border border-gray-300 rounded-lg max-h-60 overflow-auto mt-1">
                  {suggestions.map((place) => (
                    <li
                      key={place.place_id}
                      onClick={() => handleSelect(place)}
                      className="cursor-pointer px-4 py-2 hover:bg-blue-100"
                    >
                      {place.display_name}
                    </li>
                  ))}
                </ul>
              )}

              {/* Optionally show the selected location */}
              {(user?.role === 'hospital' ? user?.address : location) && (
                <p className="mt-2 text-green-700">
                  Selected location: <strong>{user?.role === 'hospital' ? user.address : location}</strong>
                </p>
              )}
            </div>
          </div>


          <div>
            <p className="text-lg font-semibold text-gray-800">Experience</p>
            <select
              required
              value={level}
              className="w-full px-4 py-2 border-2  border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              onChange={e => setLevel(e.target.value)}
              placeholder="select"
            >
              <option value="" disabled >--select--</option>
              <option value="fresher">fresher</option>
              <option value="1 years">1-2year</option>
              <option value="2-4 years">2-4 years</option>
              <option value="5 & above">5&Above</option>
            </select>
          </div>
        </div>
        <input
          required
          type="date"
          onChange={e => setDate(e.target.value)}
          className="mb-4 flex flex-col w-full border border-gray-300 rounded-lg p-3 space-y-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
          value={date}
          min={new Date().toISOString().split('T')[0]}
        />

        <div className="mb-4 flex flex-col w-full border border-gray-300 rounded-lg p-3 space-y-2 focus:outline-none focus:ring-2 focus:ring-blue-400" >
          <p>Starting time -24Hr</p>
          <input required type="time" onChange={e => setStartingtime(e.target.value)} value={startingTime} />
        </div>
        <div className="mb-4 flex flex-col w-full border border-gray-300 rounded-lg p-3 space-y-2 focus:outline-none focus:ring-2 focus:ring-blue-400" >
          <p>Ending time -24Hr</p>
          <input required type="time" onChange={e => setEndingtime(e.target.value)} value={endingTime} />
        </div>
        <div>
          <p className="text-lg font-semibold text-gray-800">Salary</p>
          <motion.input
            type="text"
            min="1"
            required
            className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter salary"
            onChange={e => setSalary(e.target.value)}
            value={salary}

          />
        </div>
        <div>
          <p className="text-lg font-semibold text-gray-800">Preferences</p>
          <motion.input
            type="text"

            onChange={e => setPreferences(e.target.value)}
            value={preferences}
            className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter preferences"

          />
        </div>



        <div className="mt-4 flex justify-center">
          <motion.button
            type="submit"
            className="bg-blue-600 text-white px-8 py-3 rounded-full hover:bg-blue-700 transition-all"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.98 }}
          >
            Add Job
          </motion.button>
        </div>
      </div>
      <ToastContainer />
    </motion.form>
  )
}

export default Addjobs
