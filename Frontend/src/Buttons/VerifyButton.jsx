import { useState, useEffect } from "react";
import { useNursedata } from "../Zustand/zustanditems"; // adjust path if needed

const VerifyButton = ({ nurseId, initiallyVerified = false }) => {
    const [isVerified, setIsVerified] = useState(initiallyVerified);
    const [loading, setLoading] = useState(false);
    const verifynurse = useNursedata((state) => state.verifynurse);

    const handleVerify = async () => {
        if (isVerified || loading) return;

        setLoading(true);
        try {
            const response = await verifynurse(nurseId, true);
            if (response?.success) {
                setIsVerified(true);
            } else {
                alert(response?.message || "Verification failed");
            }
        } catch (err) {
            console.error("Error verifying nurse:", err);
            alert("An error occurred during verification.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <button
            onClick={handleVerify}
            disabled={isVerified || loading}
            className={`px-4 py-2 rounded-md font-semibold transition duration-200 ${isVerified
                ? "bg-gray-400 cursor-not-allowed text-white"
                : "bg-blue-600 hover:bg-blue-700 text-white"
                }`}
        >
            {isVerified ? "Verified" : loading ? "Verifying..." : "Verify"}
        </button>
    );
};

export default VerifyButton;
