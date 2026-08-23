import React, { useEffect } from 'react'
import Navbar from '../components/Navbar'
import { Outlet } from 'react-router-dom'
import AppliedJobCard from '../components/AppliedJobCard'
import { useApplicationStore, useNursedata } from '../Zustand/zustanditems'
import Loading from '../components/Loading'

const AppliedJobs = () => {
    const { fechallApplications, applicationData } = useApplicationStore()

    const nurse = useNursedata(state => state.Nurse)
    useEffect(() => {
        fechallApplications()
    }, [fechallApplications])

    if (!nurse?._id) {
        return <div>Loading nurse data…</div>
    }

    const myApplications = applicationData
        .filter(msg => msg.nurse?._id === nurse._id)
        .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt))


    return (
        <div>
            <div className="fixed  bg-white top-0 left-0 right-0 z-50">
                <Navbar />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 mt-6 ">
                {myApplications.length === 0 ? (
                    <Loading />
                ) : (
                    myApplications.map((msg, idx) => (
                        <AppliedJobCard key={msg._id || idx} msg={msg} />
                    ))
                )}
            </div>
            <Outlet />
        </div>
    )
}

export default AppliedJobs
