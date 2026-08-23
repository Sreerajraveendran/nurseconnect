import React from "react";
import { useNavigate } from "react-router-dom";
import { useNursedata } from "../Zustand/zustanditems";
import { AlertCircle } from "lucide-react";

const AgreementNotice = () => {
    const navigate = useNavigate();
    const nurse = useNursedata((state) => state.Nurse);

    if (!nurse?.agreement) {
        return (
            <div className="bg-yellow-100 border border-yellow-300 text-yellow-800 px-6 py-4 rounded-lg shadow-md mt-6 flex items-start gap-3 max-w-3xl mx-auto max-md:mx-10">
                <AlertCircle className="mt-1" />
                <div>
                    <p className="font-semibold">Action Required:</p>
                    <p className="mb-2">
                        You must review and accept the <strong>Nurse Connect Agreement</strong> before using the platform.
                    </p>
                    <button
                        onClick={() => navigate("/agreement")}
                        className="bg-blue-700 text-white px-4 py-2 rounded hover:bg-blue-800 transition-all"
                    >
                        Review & Accept Agreement
                    </button>
                </div>
            </div>
        );
    }

    return null; // No notice if agreement is already accepted
};

export default AgreementNotice;
