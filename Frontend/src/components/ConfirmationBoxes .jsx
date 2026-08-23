import { useEffect } from 'react';
import { useConfirmation, useNursedata } from '../Zustand/zustanditems';
import moment from 'moment';
import { assets } from '../assets/assets';

const ConfirmationBoxes = () => {
    const { updateConfirmation, loading, error, getConfirms, allconfirmations } = useConfirmation();
    const nurse = useNursedata(state => state.Nurse);

    useEffect(() => {
        const interval = setInterval(() => {
            getConfirms();
        }, 500);

        return () => clearInterval(interval);
    }, [getConfirms]);

    const handleDecision = (id, confirms) => {
        updateConfirmation(id, { confirms, hidden: true });
    };

    return (
        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {loading && <p className="col-span-full text-blue-500">Updating...</p>}
            {error && <p className="col-span-full text-red-500">{error}</p>}

            {allconfirmations.length === 0 ? (
                <p className="col-span-full text-gray-500">No pending confirmations.</p>
            ) : (
                allconfirmations
                    .filter(item => nurse?.name === item.notificationdata?.nurse?.name && item.hidden !== true)
                    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                    .map((item) => (
                        <div
                            key={item._id}
                            className="relative w-full max-w-sm mx-auto rounded-2xl bg-white p-6 pt-14 [box-shadow:rgba(60,64,67,0.3)_0_1px_2px_0,rgba(60,64,67,0.15)_0_2px_6px_2px] transition-shadow hover:shadow-xl"
                        >
                            {/* Top Icon */}
                            <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 mt-1">
                                <img src={assets.messageicon} className='w-6' alt="" />
                            </div>

                            {/* Title */}
                            <h5 className="text-sm font-semibold mb-2 text-zinc-700">
                                New Confirmation Request
                            </h5>

                            {/* Description */}
                            <p className="text-sm text-justify text-zinc-600 mb-4">
                                Hi <span className="font-medium text-gray-800">{item.notificationdata?.nurse?.name || 'Applicant'}</span>, you applied for the <span className="font-medium">{item.notificationdata.job.category}</span> shift on <span className="font-medium">{moment(item.notificationdata.job.date).format('DD/MM/YYYY')}</span> in <span className="font-medium">{item.notificationdata.job.location}</span> for <span className="font-medium">{item.notificationdata.job.user.name}</span>.
                            </p>

                            {/* Buttons */}
                            <div className="flex justify-between items-center gap-3">
                                <button
                                    onClick={() => handleDecision(item._id, "Accepted")}
                                    className="flex-1 py-2 text-sm font-semibold rounded-lg border border-green-300 text-green-600 hover:bg-green-500 hover:text-white transition-colors"
                                >
                                    Accept
                                </button>

                                <button
                                    onClick={() => handleDecision(item._id, "Rejected")}
                                    className="flex-1 py-2 text-sm font-semibold rounded-lg border border-red-300 text-red-600 hover:bg-red-500 hover:text-white transition-colors"
                                >
                                    Reject
                                </button>
                            </div>


                        </div>
                    ))
            )}
        </div>
    );
};

export default ConfirmationBoxes;
