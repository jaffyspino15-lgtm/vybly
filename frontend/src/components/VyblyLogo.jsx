import React from 'react';

// Bespoke feminine, futuristic VYBLY brand emblem:
// Intersecting sculptural petal-crescent arcs enclosing a floating pearl core.
export default function VyblyLogo({ className = 'h-5 w-5 text-[#5D476E]' }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Outer sculpted orbital petal arc */}
      <path
        d="M16 4.5C21.8 4.5 26.5 9.2 26.5 15C26.5 21.8 20.6 27.5 16 27.5C11.4 27.5 5.5 21.8 5.5 15C5.5 9.2 10.2 4.5 16 4.5Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeOpacity="0.4"
      />
      {/* Sweeping futuristic V-ribbon wing */}
      <path
        d="M7.5 11.2C10.8 11.2 13.7 15.2 16 22.8C18.3 15.2 21.2 11.2 24.5 11.2"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Inner crescent halo */}
      <path
        d="M11.2 13.5C12.8 10.6 14.3 9.2 16 9.2C17.7 9.2 19.2 10.6 20.8 13.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeOpacity="0.78"
      />
      {/* Floating pearl core */}
      <circle cx="16" cy="14.2" r="2.1" fill="currentColor" />
    </svg>
  );
}
