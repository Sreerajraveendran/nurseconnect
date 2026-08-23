import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useNursedata } from '../Zustand/zustanditems';
import { ToastContainer, toast } from 'react-toastify';
import { BASE_URL } from '../../config';
const NurseRegister = () => {

    const [step, setStep] = useState(1);
    const updateNurse = useNursedata((state) => state.updateNurse)
    const nurse = useNursedata((state) => state.Nurse)
    const [sslcPreviewError, setSSLCPreviewError] = useState(false);
    const [hsPreviewError, setHsPreviewError] = useState(false);
    const [nursingPreviewError, setNursingPreviewError] = useState(false);
    const [experiencePreviewError, setExperiencePreviewError] = useState(false);

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        phone: "",
        image: null,
        address: "",
        SSLCcertificate: null,
        HScertificate: null,
        Nursingcertificate: null,
        SSLCschool: "",
        SSLCmark: '',
        HSschool: '',
        HSmark: '',
        Nursingcollege: '',
        Nursingmark: '',
        about: "",
        experience: "",
        experienceCertificate: null,
        softskill: [""],
        registered: false
    });
    const [certificatePreviews, setCertificatePreviews] = useState({
        SSLCcertificate: null,
        HScertificate: null,
        Nursingcertificate: null,
        image: null,
        experienceCertificate: null
    });

    const handleChange = (e) => {
        const { name, value, files } = e.target;
        const file = files?.[0];
        if (file) {
            if (["SSLCcertificate", "HScertificate", "Nursingcertificate", "image", "experienceCertificate"].includes(name)) {
                setCertificatePreviews((prev) => ({
                    ...prev,
                    [name]: URL.createObjectURL(file),
                }));
            }

            setFormData((prev) => ({
                ...prev,
                [name]: file,
            }));
        } else {
            setFormData((prev) => ({
                ...prev,
                [name]: value,
            }));
        }
    };

    const handleSoftSkillChange = (index, value) => {
        const newSkills = [...formData.softskill];
        newSkills[index] = value;
        setFormData((prev) => ({ ...prev, softskill: newSkills }));
    };

    const addSoftSkill = () => {
        setFormData((prev) => ({
            ...prev,
            softskill: [...prev.softskill, ""],
        }));
    };

    const nextStep = () => setStep(step + 1);
    const prevStep = () => setStep(step - 1);
    const isStep1Valid = () => {
        return (
            formData.name.trim() !== "" &&
            formData.email.trim() !== "" &&
            formData.phone.trim() !== "" &&
            formData.image !== null &&
            formData.address.trim() !== ""
        );
    };
    const isStep2Valid = () => {
        return formData.SSLCcertificate !== null &&
            formData.SSLCmark !== "" &&
            formData.SSLCschool !== "" &&
            formData.HSmark !== "" &&
            formData.HSschool !== "" &&
            formData.HScertificate !== null &&
            formData.Nursingmark !== "" &&
            formData.Nursingcollege !== "" &&
            formData.Nursingcertificate !== null;
    };
    const handleSubmit = async () => {
        if (nurse && nurse._id) {
            const updatedData = {
                ...formData,
                registered: true,
            };
            await handleUpdateProfile(nurse._id, updatedData);
            console.log("Submitted");

        } else {
            console.error("Nurse ID is missing!");
            alert("Nurse ID is missing. Please try again.");
        }
    }

    const handleUpdateProfile = async (id, updateData) => {
        console.log("image", updateData.image); // should be a File
        console.log("New formData:", formData);
        try {
            const result = await updateNurse(id, updateData);
            if (result.success) {
                toast.success("Profile updated successfully!", {
                    position: "top-right",
                    autoClose: 3000,
                    hideProgressBar: false,
                    closeOnClick: true,
                    pauseOnHover: true,
                    draggable: true,
                    progress: undefined,
                    theme: "colored",
                });
            } else {
                alert("Failed: " + result.message);
            }
        } catch (err) {
            console.error("Error updating profile:", err);
            alert("Failed to update profile.");
        }
    }
    useEffect(() => {
        if (nurse) {
            const previews = {};
            if (nurse.image) {
                previews.image = typeof nurse.image === "string" ? nurse.image : `${BASE_URL}/uploads/${nurse.image}`;
            }
            if (nurse.SSLCcertificate) {
                previews.SSLCcertificate = typeof nurse.SSLCcertificate === "string" ? nurse.SSLCcertificate : URL.createObjectURL(nurse.SSLCcertificate);
            }
            if (nurse.HScertificate) {
                previews.HScertificate = typeof nurse.HScertificate === "string" ? nurse.HScertificate : URL.createObjectURL(nurse.HScertificate);
            }
            if (nurse.Nursingcertificate) {
                previews.Nursingcertificate = typeof nurse.Nursingcertificate === "string" ? nurse.Nursingcertificate : URL.createObjectURL(nurse.Nursingcertificate);
            }
            if (nurse.experienceCertificate) {
                previews.experienceCertificate = typeof nurse.experienceCertificate === "string" ? nurse.experienceCertificate : URL.createObjectURL(nurse.experienceCertificate);

            }
            setCertificatePreviews(previews);
        }
    }, [nurse]);

    useEffect(() => {
        if (nurse) {
            setFormData({
                name: nurse.name || "",
                email: nurse.email || "",
                phone: nurse.phone || "",
                address: nurse.address || "",
                about: nurse.about || "",
                experience: nurse.experience || "",
                softskill: Array.isArray(nurse.softskill) ? nurse.softskill : [""],  // Ensure it's an array
                // Files will remain null until re-uploaded
                image: nurse.image || null,
                SSLCcertificate: nurse.SSLCcertificate || null,
                HScertificate: nurse.HScertificate || null,
                Nursingcertificate: nurse.Nursingcertificate || null,
                experienceCertificate: nurse.experienceCertificate || null,
                SSLCschool: nurse.SSLCschool || '',
                SSLCmark: nurse.SSLCmark || '',
                HSschool: nurse.HSschool || '',
                HSmark: nurse.HSmark || '',
                Nursingcollege: nurse.Nursingcollege || '',
                Nursingmark: nurse.Nursingmark || '',
            });
        }
    }, [nurse]);
    const removeSoftSkill = (index) => {
        setFormData((prev) => ({
            ...prev,
            softskill: prev.softskill.filter((_, i) => i !== index)
        }));
    };
    useEffect(() => {
        setSSLCPreviewError(false);
    }, [certificatePreviews.SSLCcertificate]);
    useEffect(() => {
        setHsPreviewError(false);
    }, [certificatePreviews.HScertificate]);
    useEffect(() => {
        setNursingPreviewError(false);
    }, [certificatePreviews.Nursingcertificate]);
    useEffect(() => {
        setExperiencePreviewError(false);
    }, [certificatePreviews.experienceCertificate]);


    return (
        <div className="min-h-screen bg-gray-100 ">
            <div className="fixed  bg-white top-0 left-0 right-0 z-50">
                <Navbar />
            </div>
            <div className="max-w-4xl mx-auto p-6 bg-white shadow-xl rounded-xl mt-14 pt-16">
                <h1 className="text-2xl font-bold text-center text-blue-600 mb-6">
                    Nurse Registration
                </h1>
                <div className="flex items-center justify-between max-w-xl mx-auto mb-8">
                    {["1", "2", "3"].map((label, index) => (
                        <React.Fragment key={label}>
                            <div className="flex flex-col items-center">
                                <div
                                    className={`w-10 h-10 flex items-center justify-center rounded-full font-bold border-2
          ${step > index ? "bg-blue-600 text-white border-blue-600" : step === index + 1 ? "bg-blue-100 text-blue-600 border-blue-600" : "bg-gray-100 text-gray-400 border-gray-300"}`}
                                >
                                    {label}
                                </div>
                                <span className="text-sm mt-2 text-gray-600">
                                    {index === 0 ? "Basic" : index === 1 ? "Education" : "About"}
                                </span>
                            </div>
                            {index < 2 && (
                                <div className={`flex-1 h-1 mx-1 mb-5  ${step > index + 1 ? "bg-blue-600" : "bg-gray-300"}`}></div>
                            )}
                        </React.Fragment>
                    ))}
                </div>

                {/* Step 1 */}
                {step === 1 && (
                    <div className="space-y-4">
                        <h2 className="text-xl font-semibold text-gray-700">Basic Information</h2>
                        <input name="name" value={formData.name} onChange={handleChange} placeholder="Full Name" className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400" />
                        <input name="email" type="email" value={formData.email} onChange={handleChange} placeholder="Email Address" className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400" />
                        <input name="phone" value={formData.phone} onChange={handleChange} placeholder="Phone Number" className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400" />
                        <div className="mb-4 flex flex-col w-full border border-gray-300 rounded-lg p-3 space-y-2">
                            <div className="flex items-center justify-between">
                                <label className="font-medium text-gray-700">Profile Image</label>

                                <input
                                    type="file"
                                    name="image"
                                    accept="image/*"
                                    onChange={handleChange}
                                    className="text-sm text-gray-700
                                    file:rounded-full file:border-0
                                     file:mr-4 file:py-2 file:px-4
                                     file:bg-blue-50 file:text-blue-700
                                    file:text-sm file:font-semibold
                                     hover:file:bg-blue-100"
                                />
                            </div>
                            {certificatePreviews.image && (
                                <img
                                    src={
                                        certificatePreviews.image.startsWith("http") || certificatePreviews.image.startsWith("blob:")
                                            ? certificatePreviews.image
                                            : `${BASE_URL}/uploads/${certificatePreviews.image}`
                                    }
                                    alt="Preview"
                                    className="w-24 h-24 rounded-lg object-cover border"
                                />
                            )}

                        </div>



                        <textarea name="address" value={formData.address} onChange={handleChange} placeholder="Address" className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400" />
                        <div className="text-right">
                            <button
                                onClick={() => {
                                    if (isStep1Valid()) {
                                        nextStep();
                                    } else {
                                        alert("Please fill in all required fields before proceeding.");
                                    }
                                }}
                                className={`px-6 py-2 text-white rounded-lg transition ${isStep1Valid() ? "bg-blue-600 hover:bg-blue-700" : "bg-gray-400 cursor-not-allowed"
                                    }`}
                                disabled={!isStep1Valid()}
                            >
                                Next
                            </button>
                        </div>

                    </div>
                )}

                {/* Step 2 */}
                {step === 2 && (
                    <div className="space-y-6 bg-white p-6 rounded-xl ">
                        <h2 className="text-2xl font-bold text-blue-700">Educational Qualification</h2>

                        <div className="mb-4 flex flex-col w-full border border-gray-300 rounded-lg p-3 space-y-2">
                            <label className="font-medium text-gray-700">SSLC Certificate</label>

                            {/* SSLC Mark */}
                            <input
                                name="SSLCmark"
                                value={formData.SSLCmark}
                                onChange={handleChange}
                                placeholder="SSLC Mark"
                                className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                            />

                            {/* SSLC School */}
                            <input
                                type="text"
                                name="SSLCschool"
                                placeholder="School"
                                value={formData.SSLCschool}
                                onChange={handleChange}
                                className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                            />

                            {/* SSLC File Upload */}
                            <input
                                name="SSLCcertificate"
                                type="file"
                                multiple
                                onChange={handleChange}
                                className="text-sm text-gray-700
                                `file:rounded-full file:border-0
                                file:mr-4 file:py-2 file:px-4
                                 file:bg-blue-50 file:text-blue-700
                                file:text-sm file:font-semibold
                                 hover:file:bg-blue-100"
                            />
                            {certificatePreviews.SSLCcertificate && !sslcPreviewError && (
                                <img
                                    src={
                                        certificatePreviews.SSLCcertificate.startsWith("http") ||
                                            certificatePreviews.SSLCcertificate.startsWith("blob:")
                                            ? certificatePreviews.SSLCcertificate
                                            : `${BASE_URL}/uploads${certificatePreviews.SSLCcertificate}`
                                    }
                                    alt="SSLC Certificate Preview"
                                    width="100%"
                                    height="24px"
                                    className="w-24 h-24 rounded-lg object-cover border"
                                    onError={() => setSSLCPreviewError(true)}
                                />
                            )}

                        </div>


                        <div className="mb-4 flex flex-col w-full border border-gray-300 rounded-lg p-3 space-y-2">
                            <label className="block text-gray-600 font-medium">Higher Secondary Certificate</label>

                            <input
                                name="HSmark"
                                value={formData.HSmark}
                                onChange={handleChange}
                                placeholder="Higher Secondary Mark"
                                className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                            />


                            <input
                                type="text"
                                name="HSschool"
                                placeholder="School"
                                value={formData.HSschool}
                                onChange={handleChange}
                                className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                            />
                            <input
                                name="HScertificate"
                                type="file"
                                multiple
                                onChange={handleChange}
                                className="text-sm text-gray-700
                                file:rounded-full file:border-0
                                 file:mr-4 file:py-2 file:px-4
                                 file:bg-blue-50 file:text-blue-700
                                file:text-sm file:font-semibold
                                 hover:file:bg-blue-100"/>
                            {certificatePreviews.HScertificate && !hsPreviewError && (
                                <>
                                    <img
                                        src={
                                            certificatePreviews.HScertificate.startsWith("http") ||
                                                certificatePreviews.HScertificate.startsWith("blob:")
                                                ? certificatePreviews.HScertificate
                                                : `${BASE_URL}/uploads/${certificatePreviews.HScertificate}`
                                        }
                                        alt="Nursing Certificate Preview"
                                        width="100%"
                                        height="24px"
                                        className="w-24 h-24 rounded-lg object-cover border"
                                        onError={() => setHsPreviewError(true)}
                                    />

                                </>
                            )}

                        </div>

                        <div className="mb-4 flex flex-col w-full border border-gray-300 rounded-lg p-3 space-y-2">
                            <label className="block text-gray-600 font-medium">Nursing Certificate</label>
                            <input
                                placeholder='mark'
                                type='text'
                                name='Nursingmark'
                                value={formData.Nursingmark}
                                onChange={handleChange}
                                className="mb-4 flex flex-col w-full border border-gray-300 rounded-lg p-3 space-y-2 focus:outline-none focus:ring-2 focus:ring-blue-400" />
                            <input type="text"
                                placeholder='College'
                                name='Nursingcollege'
                                value={formData.Nursingcollege} onChange={handleChange} className="mb-4 flex flex-col w-full border border-gray-300 rounded-lg p-3 space-y-2 focus:outline-none focus:ring-2 focus:ring-blue-400" />
                            <input
                                name="Nursingcertificate"
                                type="file"
                                multiple
                                onChange={handleChange}
                                className="text-sm text-gray-700
                                file:rounded-full file:border-0
                                 file:mr-4 file:py-2 file:px-4
                                 file:bg-blue-50 file:text-blue-700
                                file:text-sm file:font-semibold
                                 hover:file:bg-blue-100"                             />
                            {certificatePreviews.Nursingcertificate && !nursingPreviewError && (
                                <>
                                    {/* Image preview, fallback to PDF if image fails to load */}
                                    <img
                                        src={
                                            certificatePreviews.Nursingcertificate.startsWith("http") ||
                                                certificatePreviews.Nursingcertificate.startsWith("blob:")
                                                ? certificatePreviews.Nursingcertificate
                                                : `${BASE_URL}/uploads/${certificatePreviews.Nursingcertificate}`
                                        }
                                        alt="Nursing Certificate Preview"
                                        width="100%"
                                        height="24px"
                                        className="w-24 h-24 rounded-lg object-cover border"
                                        onError={() => setNursingPreviewError(true)}
                                    />

                                </>
                            )}


                        </div>

                        <div className="flex justify-between pt-6">
                            <button
                                onClick={prevStep}
                                className="px-6 py-2 bg-gray-400 text-white rounded-lg hover:bg-gray-500 transition"
                            >
                                Back
                            </button>
                            <button
                                onClick={() => {
                                    if (isStep2Valid()) {
                                        nextStep();
                                    } else {
                                        alert("Please upload all required certificates before proceeding.");
                                    }
                                }}
                                className={`px-6 py-2 text-white rounded-lg transition ${isStep2Valid() ? "bg-blue-600 hover:bg-blue-700" : "bg-gray-400 cursor-not-allowed"
                                    }`}
                                disabled={!isStep2Valid()}
                            >
                                Next
                            </button>

                        </div>
                    </div>
                )}


                {/* Step 3 */}
                {step === 3 && (
                    <div className="space-y-6 bg-white p-6 rounded-xl ">
                        <h2 className="text-2xl font-bold text-blue-700">About You</h2>

                        <div>
                            <label className="block mb-2 text-gray-600 font-medium">About Me:</label>
                            <textarea
                                name="about"
                                value={formData.about}
                                onChange={handleChange}
                                placeholder="Tell us about yourself..."
                                rows={4}
                                className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
                            />
                        </div>
                        <div className='w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400' >
                            <p className="text-lg font-semibold text-gray-800">Experience</p>
                            <select
                                name="experience"
                                value={formData.experience}
                                onChange={handleChange}
                                className="w-full p-3 mt-2 mb-2 text-gray-700 bg-white border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-300 ease-in-out hover:shadow-md"
                            >
                                <option value="" disabled>-- Select Experience --</option>
                                <option value="0">Fresher</option>
                                <option value="1 years">1-2 years</option>
                                <option value="2-4 years">2-4 years</option>
                                <option value="5 & above">5 & above</option>
                            </select>

                            <input
                                name="experienceCertificate"
                                type="file"
                                multiple
                                onChange={handleChange}
                                className="text-sm text-gray-700
                                `file:rounded-full file:border-0
                                file:mr-4 file:py-2 file:px-4 mb-2
                                 file:bg-blue-50 file:text-blue-700
                                file:text-sm file:font-semibold
                                 hover:file:bg-blue-100"
                            />
                            {certificatePreviews.experienceCertificate && !experiencePreviewError && (
                                <img
                                    src={
                                        certificatePreviews.experienceCertificate.startsWith("http") ||
                                            certificatePreviews.experienceCertificate.startsWith("blob:")
                                            ? certificatePreviews.experienceCertificate
                                            : `${BASE_URL}/uploads/${certificatePreviews.experienceCertificate}`
                                    }
                                    alt="SSLC Certificate Preview"
                                    width="100%"
                                    height="24px"
                                    className="w-24 h-24 rounded-lg object-cover border"
                                    onError={() => setExperiencePreviewError(true)}
                                />
                            )}
                        </div>
                        <div>
                            <label className="block text-sm font-medium">Soft Skills</label>
                            {formData.softskill.map((skill, index) => (
                                <div key={index} className="flex items-center gap-2 mb-2">
                                    <input
                                        type="text"
                                        value={skill}
                                        onChange={(e) => handleSoftSkillChange(index, e.target.value)}
                                        className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                                        placeholder={`Soft skill ${index + 1}`}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => removeSoftSkill(index)}
                                        className="text-red-500 font-bold transform transition-transform duration-300 hover:scale-150"
                                    >
                                        &times;
                                    </button>
                                </div>
                            ))}
                            <button
                                type="button"
                                onClick={addSoftSkill}
                                className="px-6 py-2 bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition overflow-hidden"
                            >
                                <p className='transition hover:rotate-90 '>+</p>
                            </button>

                        </div>

                        <div className="flex justify-between pt-4">
                            <button
                                onClick={prevStep}
                                className="px-6 py-2 bg-gray-400 text-white rounded-lg hover:bg-gray-500 transition"
                            >
                                Back
                            </button>
                            <button
                                className="px-6 py-2 bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition"
                                onClick={handleSubmit}
                            >
                                Submit
                            </button>
                        </div>
                    </div>
                )}
                <ToastContainer />

            </div>
            <div className='mt-10'>
                <Footer />
            </div>
        </div>
    );
};

export default NurseRegister;
