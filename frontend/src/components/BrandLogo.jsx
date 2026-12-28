import React from 'react';

export default function BrandLogo({ size = 32 }) {
  return (
    <div
      className="relative flex items-center justify-center rounded-xl bg-white shadow-sm border border-slate-200/80 overflow-hidden shrink-0"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 32 32"
        className="w-5 h-5"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="ss-prism" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6366F1" />
            <stop offset="40%" stopColor="#0EA5E9" />
            <stop offset="72%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>
        {/* Minimal isometric spatial prism */}
        <path
          d="M16 4L27 10.2V21.8L16 28L5 21.8V10.2L16 4Z"
          stroke="url(#ss-prism)"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M16 4V16M16 16L27 10.2M16 16L5 10.2M16 16V28"
          stroke="url(#ss-prism)"
          strokeWidth="1.6"
          strokeLinejoin="round"
          strokeOpacity="0.6"
        />
        <circle cx="16" cy="16" r="2.75" fill="#0F172A" />
      </svg>
    </div>
  );
}
