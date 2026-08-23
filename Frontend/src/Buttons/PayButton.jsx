import { useState } from "react";

const iconRotateKeyframes = `
  @keyframes iconRotate {
    0% {
      opacity: 0;
      visibility: hidden;
      transform: translateY(10px) scale(0.5);
    }
    5%, 15% {
      opacity: 1;
      visibility: visible;
      transform: translateY(0) scale(1);
    }
    20%, 100% {
      opacity: 0;
      visibility: hidden;
      transform: translateY(-10px) scale(0.5);
    }
  }
`;

const checkmarkAppearKeyframes = `
  @keyframes checkmarkAppear {
    0% {
      opacity: 0;
      transform: scale(0.5) rotate(-45deg);
    }
    50% {
      opacity: 0.5;
      transform: scale(1.2) rotate(0deg);
    }
    100% {
      opacity: 1;
      transform: scale(1) rotate(0deg);
    }
  }
`;

// Inject styles dynamically
const styleSheet = document.styleSheets[0];
styleSheet.insertRule(iconRotateKeyframes, styleSheet.cssRules.length);
styleSheet.insertRule(checkmarkAppearKeyframes, styleSheet.cssRules.length);

export const PayButton = ({ className = "", onClick }) => {
  const [isActive, setIsActive] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  return (
    <button
      className={`relative flex items-center gap-2.5 px-6 py-3 text-base font-semibold bg-gray-900 text-white rounded-lg cursor-pointer transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg focus:outline-none`}
      onClick={onClick}

      onMouseDown={() => setIsActive(true)}
      onMouseUp={() => setIsActive(false)}
      onMouseLeave={() => {
        setIsActive(false);
        setIsHovered(false);
      }}
      onMouseEnter={() => setIsHovered(true)}
    >
      <span className="select-none">Pay Now</span>

      <div className="relative w-6 h-6">
        {/* Wallet Icon (default visible) */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="currentColor"
          className={`absolute top-0 left-0 w-6 h-6 text-green-500 transition-opacity duration-300 ${!isHovered && !isActive ? "opacity-100 visible" : "opacity-0 invisible"
            }`}
        >
          <path d="M21,18V19A2,2 0 0,1 19,21H5C3.89,21 3,20.1 3,19V5A2,2 0 0,1 5,3H19A2,2 0 0,1 21,5V6H12C10.89,6 10,6.9 10,8V16A2,2 0 0,0 12,18M12,16H22V8H12M16,13.5A1.5,1.5 0 0,1 14.5,12A1.5,1.5 0 0,1 16,10.5A1.5,1.5 0 0,1 17.5,12A1.5,1.5 0 0,1 16,13.5Z" />
        </svg>

        {/* Animated Icons */}
        {["M20,8H4V6H20M20,18H4V12H20M20,4H4C2.89,4 2,4.89 2,6V18C2,19.11 2.89,20 4,20H20C21.11,20 22,19.11 22,18V6C22,4.89 21.11,4 20,4Z",
          "M2,17H22V21H2V17M6.25,7H9V6H6V3H18V6H15V7H17.75L19,17H5L6.25,7M9,10H15V8H9V10M9,13H15V11H9V13Z",
          "M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z"
        ].map((path, i) => (
          <svg
            key={i}
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="absolute top-0 left-0 w-6 h-6 text-green-500"
            style={{
              opacity: !isActive && isHovered ? 0 : 0,
              visibility: "hidden",
              animationName: !isActive && isHovered ? "iconRotate" : "none",
              animationDuration: "2.5s",
              animationIterationCount: "infinite",
              animationDelay: `${i * 0.5}s`,
            }}
          >
            <path d={path} />
          </svg>
        ))}

        {/* Check Icon */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="currentColor"
          className={`absolute top-0 left-0 w-6 h-6 text-green-500 transition-all duration-300`}
          style={{
            opacity: isActive ? 1 : 0,
            visibility: isActive ? "visible" : "hidden",
            transformOrigin: "center",
            transform: isActive ? "scale(1) rotate(0deg)" : "scale(0.5) rotate(-45deg)",
            animationName: isActive ? "checkmarkAppear" : "none",
            animationDuration: "0.6s",
            animationFillMode: "forwards",
          }}
        >
          <path d="M9,16.17L4.83,12L3.41,13.41L9,19L21,7L19.59,5.59L9,16.17Z" />
        </svg>
      </div>
    </button>
  );
};
