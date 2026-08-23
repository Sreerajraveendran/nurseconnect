import React, { useEffect, useState } from "react";
import { useCertificate, useNursedata } from "../Zustand/zustanditems";
import { toast, ToastContainer } from "react-toastify";
import { BASE_URL } from "../../config";
const ApplyCertificate = () => {
    const { certificateData, createRequest } = useCertificate();
    const nurse = useNursedata(state => state.Nurse)
    const [formData, setFormData] = useState({
        email: "",
        optionalNote: "",
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [successMsg, setSuccessMsg] = useState("");
    const { fetchallRequest, allrequests } = useCertificate()

    useEffect(() => {
        fetchallRequest()
    }, [fetchallRequest])
    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccessMsg("");
        setLoading(true);

        const createPayload = {
            nurse: nurse?._id,
            email: formData.email,
            optionaldata: formData.optionalNote,
        };

        const result = await createRequest(createPayload);

        if (result.success) {
            toast.success("Applied successfully!", { theme: "colored", hideProgressBar: true, autoClose: 1500 });

            setFormData({ email: "", optionalNote: "" });
        } else {
            setError(result.message || "Failed to submit certificate request");
        }

        setLoading(false);
    };



    return (
        <div className="max-w-4xl mx-auto ">
            <h1 className="text-2xl font-bold mb-4">Apply for Experience Certificate</h1>

            <form
                onSubmit={handleSubmit}
                className="bg-white shadow-md rounded p-4 mb-6 space-y-4"
            >


                <div>
                    <label className="block font-semibold">Email</label>
                    <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        className="w-full border p-2 rounded mt-1"
                        required
                    />
                </div>

                <div>
                    <label className="block font-semibold">Optional Note</label>
                    <input
                        type="text"
                        name="optionalNote"
                        value={formData.optionalNote}
                        onChange={handleChange}
                        className="w-full border p-2 rounded mt-1"
                        placeholder="Any additional note (optional)"
                    />
                </div>

                <button
                    type="submit"
                    className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                    disabled={loading}
                >
                    {loading ? "Submitting..." : "Submit Application"}
                </button>
            </form>

            {error && <p className="text-red-600 mb-4">{error}</p>}
            {successMsg && <p className="text-green-600 mb-4">{successMsg}</p>}

            <h2 className="text-xl font-semibold mb-2">My Certificates</h2>
            <div className="overflow-x-auto">
                <table className="min-w-full bg-white border">
                    <thead>
                        <tr>
                            <th className="px-3 py-2 border">ID</th>
                            <th className="px-3 py-2 border">Nurse</th>
                            <th className="px-4 py-2 border">Email</th>
                            <th className="px-4 py-2 border max-md:hidden">Optional Note</th>
                            <th className="px-4 py-2 border">Applied Date</th>
                            <th className="px-4 py-2 border">Download</th>
                        </tr>
                    </thead>
                    <tbody>
                        {allrequests.filter((cert) => nurse._id === cert?.nurse._id).map((cert, index) => (
                            <tr key={cert._id || index} className="text-center">
                                <td className="border px-4 py-2">{index + 1}</td>
                                <td className="border px-4 py-2">{cert?.nurse?.name}</td>
                                <td className="border px-4 py-2">{cert?.email}</td>
                                <td className="border px-4 py-2 max-md:hidden">{cert?.optionaldata || "-"}</td>
                                <td className="border px-4 py-2">
                                    {new Date(cert.createdAt || cert.date).toLocaleDateString()}
                                </td>
                                <td className="border px-4 py-2">
                                    {cert.certificate ? (
                                        <a
                                            href={`${BASE_URL}/uploads/${cert.certificate}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-blue-600 underline"
                                        >
                                            View PDF
                                        </a>
                                    ) : (
                                        "No file"
                                    )}
                                </td>

                            </tr>
                        ))}
                        {allrequests.length === 0 && (
                            <tr>
                                <td colSpan="6" className="text-center p-4">
                                    No certificates found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            <ToastContainer />
        </div>
    );
};

export default ApplyCertificate;
