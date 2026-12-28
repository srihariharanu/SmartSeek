import React, { useEffect, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import HeroSection from './components/HeroSection.jsx';
import InvestigationWorkspace from './components/InvestigationWorkspace.jsx';
import CaseStudies from './components/CaseStudies.jsx';
import HowItWorks from './components/HowItWorks.jsx';
import BrandLogo from './components/BrandLogo.jsx';
import { CASE_STUDIES } from './data/cases.js';

export default function App() {
  const [activeCase, setActiveCase] = useState(CASE_STUDIES[0]);
  const [selectedEvent, setSelectedEvent] = useState(
    CASE_STUDIES[0].events.find((e) => e.severity === 'critical') || CASE_STUDIES[0].events[0]
  );
  const [currentTime, setCurrentTime] = useState(42);
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState(null);
  const [uploadedFileName, setUploadedFileName] = useState(null);

  useEffect(() => {
    return () => {
      if (uploadedVideoUrl) URL.revokeObjectURL(uploadedVideoUrl);
    };
  }, [uploadedVideoUrl]);

  const scrollToWorkspace = () => {
    const el = document.getElementById('workspace');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectCase = (caseStudy) => {
    setActiveCase(caseStudy);
    const focus =
      caseStudy.events.find((e) => e.severity === 'critical') || caseStudy.events[0];
    setSelectedEvent(focus);
    setCurrentTime(focus ? focus.start : 0);
    if (uploadedVideoUrl) {
      URL.revokeObjectURL(uploadedVideoUrl);
      setUploadedVideoUrl(null);
      setUploadedFileName(null);
    }
    scrollToWorkspace();
  };

  const handleSelectEvent = (event) => {
    setSelectedEvent(event);
    setCurrentTime(event.start);
  };

  const handleUpdateCase = (patch) => {
    setActiveCase((prev) => ({
      ...prev,
      ...patch,
    }));
  };

  const handleUploadFile = (file) => {
    if (uploadedVideoUrl) URL.revokeObjectURL(uploadedVideoUrl);
    const url = URL.createObjectURL(file);
    setUploadedVideoUrl(url);
    setUploadedFileName(file.name);
    setCurrentTime(0);

    // Update active case metadata cleanly for local preview
    setActiveCase((prev) => ({
      ...prev,
      title: file.name,
      cameraLabel: 'LOCAL UPLOAD',
      resolution: `${(file.size / (1024 * 1024)).toFixed(1)} MB · Browser preview`,
    }));
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onAnalyzeClick={scrollToWorkspace} />

      <main className="flex-1">
        <HeroSection
          activeCase={activeCase}
          selectedEvent={selectedEvent}
          onSelectEvent={handleSelectEvent}
          currentTime={currentTime}
          onAnalyzeClick={scrollToWorkspace}
        />

        <InvestigationWorkspace
          activeCase={activeCase}
          selectedEvent={selectedEvent}
          onSelectEvent={handleSelectEvent}
          onUpdateCase={handleUpdateCase}
          currentTime={currentTime}
          setCurrentTime={setCurrentTime}
          onUploadFile={handleUploadFile}
          uploadedVideoUrl={uploadedVideoUrl}
          uploadedFileName={uploadedFileName}
        />

        <CaseStudies
          activeCaseId={activeCase.id}
          onSelectCase={handleSelectCase}
        />

        <HowItWorks />
      </main>

      <footer className="py-10 px-4 sm:px-6 border-t border-slate-200/70 bg-white/40 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={26} />
            <span className="text-sm font-semibold text-[#0F172A]">SmartSeek</span>
            <span className="text-xs text-slate-400">
              &bull; Agentic 3D Video Investigation Console
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Powered by Gemini Helium &amp; Gemini Decision-2
          </p>
        </div>
      </footer>
    </div>
  );
}
