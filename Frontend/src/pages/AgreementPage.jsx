import React, { useEffect } from "react";
import { ShieldCheck, UserCheck, CreditCard, AlertTriangle, Lock, RefreshCcw, Gavel, RulerIcon, PencilRulerIcon, LucideActivity } from "lucide-react";
import { useNursedata } from "../Zustand/zustanditems";
import { useNavigate } from "react-router-dom";
const Section = ({ icon: Icon, title, children }) => (
    <div className="bg-white  rounded-2xl p-6 mb-8 border border-blue-100">
        <div className="flex items-center mb-4">
            <Icon className="w-6 h-6 text-blue-600 mr-2" />
            <h2 className="text-xl font-semibold text-blue-700">{title}</h2>
        </div>
        <div className="text-gray-700 text-[16px] leading-relaxed">{children}</div>
    </div>
);
const AgreementPage = () => {
    const { fetchNurse } = useNursedata()
    const nurse = useNursedata((state) => state.Nurse)
    useEffect(() => {
        if (nurse?._id) {
            fetchNurse(nurse?._id); // ✅ Pass the ID
        } else {
            console.warn("No user ID available to fetch nurse");
        }
    }, [nurse?.id]);
    const navigate = useNavigate()
    return (
        <div className="bg-gray-50 min-h-screen px-6 py-12 md:px-16 text-gray-800">
            <div className="max-w-5xl mx-auto bg-white p-8 rounded-xl shadow-xl border border-blue-100">
                <h1 className="text-4xl font-bold text-center text-blue-700 mb-4">Nurse Connect  Agreement</h1>
                <p className="text-center text-gray-500 italic mb-10">
                    Effective Date: July 6, 2025
                </p>

                <div className="space-y-10 text-[17px] leading-relaxed">
                    <Section icon={ShieldCheck} title="1. Introduction">
                        Welcome to <strong>Nurse Connect</strong>. By accessing or using our platform, you agree to comply with the following terms. This agreement is applicable to all users including nurses, hospitals, and administrators.
                    </Section>

                    <Section icon={UserCheck} title="2. Eligibility">
                        All nurses must be licensed professionals . Misleading or incomplete information may result in immediate suspension.
                    </Section>

                    <Section icon={UserCheck} title="3. Rules for Nurses">
                        <ul className="list-disc list-inside space-y-2">
                            <li>Provide valid and verified credentials during registration.</li>
                            <li>Attend accepted shifts unless in emergency situations.</li>
                            <li>Repeated cancellations or no-shows may lead to suspension.</li>
                            <li>Respect patient confidentiality and hospital protocols.</li>
                            <li>Do not share your account or credentials.</li>
                        </ul>
                    </Section>


                    <Section icon={CreditCard} title="4. Payment Terms">
                        All payments must be routed through our official gateway (e.g., Stripe). Nurses  must comply with payment schedules, service fees, and terms agreed upon when confirming jobs.
                    </Section>

                    <Section icon={AlertTriangle} title="5. Account Termination">
                        We may suspend or terminate accounts found engaging in fraud, harassment, or policy violations. Nurse Connect reserves the right to investigate suspicious activity and act accordingly.
                    </Section>

                    <Section icon={Lock} title="6. Privacy Policy">
                        We value your privacy. Please review our <span className="underline text-blue-600 cursor-pointer">Privacy Policy</span> to understand how we collect and use your data.
                    </Section>

                    <Section icon={Gavel} title="7. Dispute Resolution">
                        Disputes should be first addressed via in-app support. If unresolved, Nurse Connect may escalate the matter for mediation. Cooperation from both parties is expected.
                    </Section>

                    <Section icon={RefreshCcw} title="8. Agreement Updates">
                        We may revise this agreement periodically. Users will be notified of significant changes. Continued use of the platform signifies your acceptance of updated terms.
                    </Section>
                    <Section icon={LucideActivity} title="9. Violation of Terms">
                        <p>
                            Any violation of the above terms — including misuse of the platform, dishonesty,
                            professional misconduct, harassment, or attempts to bypass platform processes — will result in
                            immediate investigation. Nurse Connect reserves the right to take actions such as:
                        </p>
                        <ul className="list-disc list-inside space-y-2 mt-2">
                            <li>Temporary or permanent account suspension</li>
                            <li>Removal from active job listings</li>
                            <li>Withholding payments or security deposits (if applicable)</li>
                            <li>Legal action if the violation causes harm or loss to other parties</li>
                        </ul>
                        <p className="mt-2">
                            We maintain a zero-tolerance policy for actions that compromise the integrity, safety, and trust
                            of our users and platform.
                        </p>
                    </Section>

                    {nurse?.agreement === false && (
                        <div className="text-center mt-6">
                            <button
                                onClick={() => navigate("/agreement-payment")}
                                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-green-600"
                            >
                                Accept Agreement & Pay ₹500
                            </button>
                        </div>
                    )}


                </div>
            </div>
        </div>
    );
};

export default AgreementPage;
