import React from 'react';

const Loading = () => {
    return (
        <div className="flex justify-center items-center h-screen  gap-4">

            <svg height="0" width="0" className="absolute">
                <defs>
                    <linearGradient id="gradN" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#FF00CC" />
                        <stop offset="100%" stopColor="#3333FF" />
                    </linearGradient>
                    <linearGradient id="gradC" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#00FFF0" />
                        <stop offset="100%" stopColor="#FF8C00" />
                    </linearGradient>
                </defs>
            </svg>


            <svg viewBox="0 0 100 100" className="w-24 h-24 animate-path">
                <path
                    d="M10 90 V10 L90 90 V10"
                    stroke="#000000"
                    strokeWidth="10"
                    fill="none"
                    className="path-style"
                    pathLength="1"
                />
            </svg>


            <svg viewBox="0 0 100 100" className="w-24 h-24 animate-path">
                <path
                    d="M80 20 Q20 20 20 50 Q20 80 85 80"
                    stroke="#000000"
                    strokeWidth="10"
                    fill="none"
                    className="path-style"
                    pathLength="1"
                />

            </svg>
        </div>
    );
};

export default Loading;
