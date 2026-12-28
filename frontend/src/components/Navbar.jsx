import React from 'react';
import BrandLogo from './BrandLogo.jsx';

export default function Navbar({ onAnalyzeClick }) {
  return (
    <header className="sticky top-0 z-40 px-4 sm:px-6 pt-4">
      <nav className="mx-auto max-w-6xl glass-card rounded-full px-4 sm:px-5 py-2.5 flex items-center justify-between">
        {/* Left: Brand mark */}
        <a href="#top" className="flex items-center gap-2.5 group">
          <BrandLogo size={32} />
          <div className="flex items-center gap-2">
            <span className="text-[15px] font-semibold tracking-tight text-[#0F172A]">
              SmartSeek
            </span>
            <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-semibold tracking-[0.08em] uppercase bg-slate-100 text-slate-500 border border-slate-200/80">
              Engine
            </span>
          </div>
        </a>

        {/* Right: Links + primary CTA */}
        <div className="flex items-center gap-2 sm:gap-5">
          <a
            href="#cases"
            className="hidden sm:inline-block text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
          >
            Explore Cases
          </a>
          <a
            href="#how-it-works"
            className="hidden sm:inline-block text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
          >
            How It Works
          </a>
          <button
            type="button"
            onClick={onAnalyzeClick}
            className="rounded-full bg-[#0F172A] hover:bg-slate-800 active:scale-[0.98] text-white text-sm font-medium px-4 sm:px-5 py-2 shadow-sm transition-all"
          >
            Analyze Video
          </button>
        </div>
      </nav>
    </header>
  );
}
