import React, { useEffect } from "react";
import { ShieldCheck } from "lucide-react";

const Popup = () => {
    useEffect(() => {
        // Prevent scrolling on mount
        document.body.style.overflow = 'hidden';

        return () => {
            // Restore scrolling on unmount
            document.body.style.overflow = '';
        };
    }, []);

    return (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50 px-4 py-6">
            <div className="rounded-2xl shadow-2xl w-full max-w-md h-[330px] relative overflow-hidden bg-transparent">
                {/* Waves */}
                <div className="hover absolute w-[540px] h-[700px] opacity-60 -left-1/2 -top-[70%] rounded-[40%] bg-gradient-to-tr from-[#af40ff] via-[#5b42f3] to-[#00ddeb] animate-spin-slow z-0" />
                <div className="absolute w-[640px] h-[700px] opacity-60 -left-1/2 top-[210px] rounded-[40%] bg-gradient-to-tr from-[#af40ff] via-[#5b42f3] to-[#00ddeb] animate-spin-slower z-0" />
                <div className="absolute w-[540px] h-[700px] opacity-60 -left-1/2 top-[210px] rounded-[40%] bg-gradient-to-tr from-[#af40ff] via-[#5b42f3] to-[#00ddeb] animate-spin-slowest z-0" />

                {/* Card Content */}
                <div className="absolute top-[5.6em] left-0 right-0 text-center z-10 text-white font-semibold text-lg">
                    <ShieldCheck className="w-12 h-12 mx-auto -mt-4 mb-4" />
                    You are Blocked
                    <div className="text-sm font-light mt-3 lowercase">system alert</div>
                </div>
            </div>
        </div>
    );
};

export default Popup;
