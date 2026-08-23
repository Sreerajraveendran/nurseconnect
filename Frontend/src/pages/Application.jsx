import React, { useState } from "react";
import Navbar from "../components/Navbar";
import { assets, jobsApplied } from "../assets/assets";
import moment from "moment/moment";
const Application = () => {
  const [isEdit, setisEdit] = useState(false)
  const [resume, setResume] = useState(null)
  return (
    <>
      <div className="fixed  bg-white top-0 left-0 right-0 z-50">
        <Navbar />
      </div>
      <div className="container px-4 min-h-[65vh] 2xl:px-20 mx-auto my-10">
        <h2 className="text-xl font-semibold">
          Your Resume
        </h2>
        <div className="flex gap-2 mb-6 mt-3">
          {
            isEdit ? <>
              <label className="flex items-center" htmlFor="resumeUpload">
                <p className="bg-blue-100 text-blue-600 px-4 py-2 rounded-lg mr-2">Select Resume</p>
                <input id="resumeUpload" onChange={(e) => setResume(e.target.files)} accept="application/pdf" type="file" hidden />
                <img src={assets.profile_upload_icon} alt="" />
              </label>
              <button className="bg-green-100 border border-green-400 rounded-lg px-4 py-2" onClick={(e) => setisEdit(false)}>Save</button>
            </> : <div className="flex gap-2">
              <a className="bg-blue-100 tetx-blue-600 px-4 py-2 rounded-lg ">resume</a>
              <button onClick={() => setisEdit(true)} className="text-gray-500 border border-gray-700 px-4 py-2 rounded-lg bg-gray-50">Edit</button>

            </div>
          }
        </div>
        <h2 className="text-xl font-semibold mb-4">Job Applied</h2>
        <table className="min-w-full bg-white border rounded-lg">
          <thead>
            <tr>
              <th className="py-3 px-4 border-b text-left">Company</th>
              <th className="py-3 px-4 border-b text-left">Job Title</th>
              <th className="py-3 px-4 border-b text-left">Location</th>
              <th className="py-3 px-4 border-b text-left">Date</th>
              <th className="py-3 px-4 border-b text-left">Status</th>
            </tr>
          </thead>
          <tbody>
            {jobsApplied.map((job) => true ? (
              <tr>
                <td className="py-2 px-4 border-b">
                  <img className="w-8 h-8" src={job.logo} alt="" />
                  {job.company}
                </td>
                <td className="py-2 px-4 border-b">{job.title}</td>
                <td className="py-2 px-4 border-b">{job.location}</td>
                <td className="py-2 px-4 border-b">{moment(job.date).format('ll')}</td>
                <td className="py-2 px-4 border-b">
                  <span className={`${job.status === "Accepted"
                    ? "bg-green-100"
                    : job.status === "Rejected"
                      ? "bg-red-100"
                      : "bg-blue-100"
                    } px-4 py-2 rounded-lg`}>
                    {job.status}
                  </span></td>
              </tr>
            ) : (null))}
          </tbody>
        </table>
      </div>

    </>
  )
};

export default Application;
