import React, { useEffect, useRef, useState } from 'react'
import { assets, viewApplicationsPageData } from '../assets/assets'
import { useApplicationStore, useUserdata, useNotificationStore, usejobdetails, useConfirmation, useReview } from '../Zustand/zustanditems'
import moment from 'moment'
import { Eye, EyeOff } from 'lucide-react'; // or use any icon library you prefer
import NurseReviews from '../components/NurseReviews';
import { BASE_URL } from '../../config';
const Viewapplication = () => {
  const { fechallApplications, applicationData } = useApplicationStore()
  const addNotification = useNotificationStore(state => state.addNotification);
  const statusMap = useNotificationStore(state => state.statusMap);
  const setApplicantStatus = useNotificationStore(state => state.setApplicantStatus);
  const jobaccepted = useApplicationStore(state => state.jobaccepted)
  const [visibleRows, setVisibleRows] = useState({});
  const [modalData, setModalData] = useState(null);  // store data of clicked applicant
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [certificateToShow, setCertificateToShow] = useState(null); // <-- ADD THIS
  const createConfirmation = useConfirmation((state) => state.addConfirmation)
  const { getConfirms, allconfirmations } = useConfirmation()
  const { fetchallReviews, allreviews } = useReview()
  useEffect(() => {
    fetchallReviews()
  }, [fetchallReviews])
  const [scale, setScale] = useState(1);
  const [transformOrigin, setTransformOrigin] = useState('center');
  const [imageError, setImageError] = useState(false);

  const imageRef = useRef(null);
  useEffect(() => {
    if (certificateToShow && imageRef.current && !imageError) {
      const imgContainer = imageRef.current.parentElement; // the div wrapping the image

      const onWheel = (e) => {
        e.preventDefault();

        const img = imageRef.current;
        if (!img) return;

        const rect = img.getBoundingClientRect();
        const offsetX = e.clientX - rect.left;
        const offsetY = e.clientY - rect.top;

        const originX = `${(offsetX / rect.width) * 100}%`;
        const originY = `${(offsetY / rect.height) * 100}%`;

        setTransformOrigin(`${originX} ${originY}`);

        let newScale = scale + (e.deltaY < 0 ? 0.1 : -0.1);
        newScale = Math.min(Math.max(newScale, 1), 4);
        setScale(newScale);
      };

      imgContainer.addEventListener('wheel', onWheel, { passive: false });

      return () => {
        imgContainer.removeEventListener('wheel', onWheel);
      };
    }
  }, [certificateToShow, imageError, scale]);

  useEffect(() => {
    const interval = setInterval(() => {
      getConfirms();
    }, 100);

    return () => clearInterval(interval); // cleanup on unmount
  }, [getConfirms]);
  useEffect(() => {
    fechallApplications()
  }, [fechallApplications])
  const { fetchjobs, jobs } = usejobdetails()
  useEffect(() => {
    fetchjobs()
  }, [fetchjobs])
  const user = useUserdata(state => state.user);

  const [disabledButtons, setDisabledButtons] = useState(() => {
    const stored = localStorage.getItem('disabledButtons');
    return stored ? JSON.parse(stored) : {};
  });
  const confirmedApplicantIds = new Set(
    allconfirmations.map(c => c.notificationdata?.applicantId)
  );
  useEffect(() => {
    if (isModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isModalOpen]);

  return (
    <div className='container mx-auto mt-10 '>
      <div >
        <table className="min-w-full border border-gray-300 shadow-lg rounded-lg  bg-white max-sm:text-sm">
          <thead className="bg-gradient-to-r from-blue-500 to-blue-700 text-white">
            <tr>
              <th className='py-2 px-4 text-left  max-md:hidden'>#</th>
              <th className='py-2 px-4 text-left'>User name</th>
              <th className='py-2 px-4 text-left'> Job Title</th>
              <th className='py-2 px-4 text-left max-md:hidden'>Date</th>
              <th className='py-2 px-4 text-left max-md:hidden'>Location</th>
              <th className='py-2 px-4 text-left'> Resume</th>
              <th className='py-2 px-4 text-left' >Confirmation</th>
              <th className='py-2 px-4 text-left'>Action</th>
            </tr>
          </thead>
          <tbody>

            {
              (applicationData || [])
                .filter((applicant) => applicant.job?.user === user?._id)
                .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt))

                .map((applicant, index) => {
                  const accept = async () => {
                    const otp = Math.floor(100000 + Math.random() * 900000).toString();
                    const formattedDate = moment(applicant.job.date).format('DD/MM/YYYY');

                    const message = `Hi ${applicant.nurse.name}, ${user.name} accepted your request for the job role "${applicant.job.title}" in ${applicant.job.location}. The verification code for this job is ${otp}, scheduled on ${formattedDate}.`;
                    console.log("date", applicant.job.date)
                    await addNotification(
                      applicant._id,
                      otp,
                      message,
                      true,
                      false,
                      new Date(applicant.job.date)
                    );
                    setApplicantStatus(applicant._id, 'Accepted');
                    await jobaccepted(
                      applicant._id,
                      "Accepted"

                    )
                  }
                  const reject = async () => {
                    const otp = "00000";
                    const message = `hii ${applicant.nurse.name} the ${user.name} reject  your request for the job role ${applicant.job.title} in ${applicant.job.location}`

                    await addNotification(

                      applicant._id,


                      otp,
                      message,
                      false
                    );
                    await jobaccepted(
                      applicant._id,
                      "Rejected"

                    )
                    setApplicantStatus(applicant._id, 'Rejected');

                  }
                  const alreadyConfirmed = confirmedApplicantIds.has(applicant._id);

                  const handleSubmit = async (applicantId) => {
                    await createConfirmation(applicantId, "Pending");
                    const newDisabledButtons = { ...disabledButtons, [applicantId]: true };
                    setDisabledButtons(newDisabledButtons);
                    localStorage.setItem('disabledButtons', JSON.stringify(newDisabledButtons));
                  };

                  const toggleVisibility = (id, applicantData) => {
                    setVisibleRows((prev) => ({
                      ...prev,
                      [id]: !prev[id],
                    }));
                    if (!isModalOpen) {
                      setModalData(applicantData);
                      setIsModalOpen(true);
                    } else {
                      setIsModalOpen(false);
                      setModalData(null);
                    }

                  };
                  const applicantConfirmation = allconfirmations.find((confirmation) => {
                    return confirmation.notificationdata?._id === applicant._id;
                  });




                  const confirmStatus = applicantConfirmation?.confirms;

                  return (
                    <tr key={applicant._id || index} className="hover:bg-blue-50 transition-colors duration-200 text-gray-700"
                    >
                      <td className='py-2 px-4 border-b text-center  max-md:hidden'>{index + 1}</td>
                      <td className='py-2 px-4 border-b '>

                        {applicant.nurse.name}
                      </td>

                      <td className="py-3 px-4 border-b font-semibold">{applicant.job?.title || 'Job not available'}</td>
                      <td className='py-2 px-4 border-b max-md:hidden'>{moment(applicant.job?.date).format('DD/MM/YYYY') || 'Location not available'}</td>
                      <td className='py-2 px-4 border-b max-md:hidden'>{applicant.job?.location || 'Location not available'}</td>
                      <td className='py-2 px-4 border-b'>
                        <button
                          onClick={() => toggleVisibility(applicant._id, applicant)}
                          className="flex items-center gap-2 text-blue-600 hover:text-blue-800"
                          aria-label={visibleRows[applicant._id] ? 'Hide Resume' : 'Show Resume'}
                        >
                          {visibleRows[applicant._id] ? (
                            <Eye className="w-5 h-5" />
                          ) : (
                            <EyeOff className="w-5 h-5" />
                          )}
                        </button>
                      </td>
                      <td className="flex items-center gap-2 py-2 px-4">

                        <button
                          onClick={() => handleSubmit(applicant._id)}
                          disabled={alreadyConfirmed || !!disabledButtons[applicant._id]}
                          className={`px-4 py-2 text-white rounded-md transition ${alreadyConfirmed || !!disabledButtons[applicant._id]
                            ? 'bg-gray-400 cursor-not-allowed'
                            : 'bg-blue-600 hover:bg-blue-700 focus:ring-2 focus:ring-blue-400'
                            }`}
                        >
                          {alreadyConfirmed ? "Sent" : "Send"}
                        </button>
                        <span
                          className={`w-4 h-4 rounded-full ${confirmStatus === 'Pending'
                            ? 'bg-yellow-400'
                            : confirmStatus === "Accepted"
                              ? 'bg-green-500'
                              : confirmStatus === 'Rejected'
                                ? 'bg-red-500'
                                : 'bg-gray-300'
                            }`}
                          title={confirmStatus || 'No status'}
                        ></span>


                      </td>

                      <td className='py-2 px-3 border-b relative'>
                        <div className='relative inline-block text-left group'>
                          {applicant.accepted !== "Pending" ? (
                            <div>{applicant.accepted}</div>
                          ) : (
                            <>
                              <button className='text-gray-500 action-button'>
                                {statusMap[applicant._id] || '...'}
                              </button>

                              {statusMap[applicant._id] === undefined && (
                                <div className='z-50 hidden absolute right-0 md:left-0 top-0 mt-2 w-32 bg-white border border-gray-200 rounded shadow group-hover:block'>
                                  <button
                                    className='block w-full text-left px-2 py-2 text-blue-500 hover:bg-gray-100'
                                    onClick={() => accept(applicant)}
                                  >
                                    Accept
                                  </button>
                                  <button
                                    className='block w-full text-left px-2 py-2 text-red-500 hover:bg-gray-100'
                                    onClick={() => reject(applicant)}
                                  >
                                    Reject
                                  </button>
                                </div>
                              )}
                            </>
                          )}
                        </div>

                      </td>

                    </tr>
                  )
                }
                )
            }
          </tbody>
        </table>
        {isModalOpen && modalData && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg max-w-lg w-full p-6 relative">
              <button
                onClick={() => {
                  setIsModalOpen(false)
                  if (modalData?._id) {
                    setVisibleRows(prev => ({
                      ...prev,
                      [modalData._id]: false
                    }));
                  }

                  setModalData(null);
                }}
                className="absolute top-3 right-3 text-gray-500 hover:text-gray-800"
                aria-label="Close modal"
              >
                ✕
              </button>
              <h2 className="text-xl font-bold mb-4">{modalData.nurse?.name}'s Resume Details</h2>
              <div className="space-y-2 text-sm max-h-[60vh] overflow-y-auto">
                {modalData.nurse?.image && modalData.nurse?.image !== 'undefined' && (

                  <img src={`${BASE_URL}/uploads/${modalData.nurse?.image}`} className="w-24 h-24 rounded-lg object-cover border"
                    alt="" />
                )}
                <p><strong>Email:</strong> {modalData.nurse?.email}</p>
                <p><strong>Phone:</strong> {modalData.nurse?.phone}</p>
                <p><strong>Address:</strong> {modalData.nurse?.address}</p>
                <p><strong>About:</strong> {modalData.nurse?.about}</p>
                <p><strong>Experience:</strong> {modalData.nurse?.experience}</p>
                <p><strong>Soft Skills:</strong> {modalData.nurse?.softskill?.join(', ') || 'N/A'}</p>

                <hr />
                <h3 className="font-semibold mt-4">Certificates & Marks:</h3>
                <p><strong>HS School:</strong> {modalData.nurse?.HSschool}</p>
                <p><strong>HS Mark:</strong> {modalData.nurse?.HSmark}</p>

                <p><strong>Nursing College:</strong> {modalData.nurse?.Nursingcollege}</p>
                <p><strong>Nursing Mark:</strong> {modalData.nurse?.Nursingmark}</p>

                <p><strong>SSLC School:</strong> {modalData.nurse?.SSLCschool}</p>
                <p><strong>SSLC Mark:</strong> {modalData.nurse?.SSLCmark}</p>
                <p>
                  <strong>SSLC Certificate:</strong>
                  <button
                    onClick={() => setCertificateToShow(modalData.nurse?.SSLCcertificate)}
                    className="ml-2 text-blue-600 hover:underline"
                  >
                    View
                  </button>
                </p>

                <p>
                  <strong>Nursing Certificate:</strong>
                  <button
                    onClick={() => setCertificateToShow(modalData.nurse?.Nursingcertificate)}
                    className="ml-2 text-blue-600 hover:underline"
                  >
                    View
                  </button>
                </p>

                <p>
                  <strong>HS Certificate:</strong>
                  <button
                    onClick={() => setCertificateToShow(modalData.nurse?.HScertificate)}
                    className="ml-2 text-blue-600 hover:underline"
                  >
                    View
                  </button>
                </p>

                <p>
                  <strong>Experience:</strong>
                  <button
                    onClick={() => setCertificateToShow(modalData.nurse?.experienceCertificate)}
                    className="ml-2 text-blue-600 hover:underline"
                  >
                    View
                  </button>
                </p>
                <NurseReviews allreviews={allreviews} nurse={modalData.nurse} />

              </div>

            </div>
          </div>
        )}
        {certificateToShow && certificateToShow !== 'undefined' && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="relative bg-white rounded-lg shadow-lg max-w-3xl p-4">
              <button
                onClick={() => {
                  setScale(1);
                  setTransformOrigin('center');
                  setCertificateToShow(null);
                  setImageError(false); // reset fallback
                }}
                className="absolute top-2 right-2 text-gray-600 hover:text-white text-xl"
                aria-label="Close Image"
              >
                ✕
              </button>

              <div
                className="overflow-hidden border rounded-lg"
                style={{ width: '24rem', height: '24rem' }}
              >
                {!imageError ? (
                  <img
                    ref={imageRef}
                    src={`${BASE_URL}/uploads/${certificateToShow}`}
                    alt="Certificate"
                    onError={() => setImageError(true)}
                    className="transition-transform duration-100 ease-in-out object-fill w-full h-full"
                    style={{
                      transform: `scale(${scale})`,
                      transformOrigin: transformOrigin
                    }}
                  />
                ) : (
                  <iframe
                    src={`{BASE_URL}/uploads/${certificateToShow}`}
                    title="Certificate PDF"
                    className="w-full h-full"
                  />
                )}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

export default Viewapplication