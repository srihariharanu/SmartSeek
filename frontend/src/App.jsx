import React, { useEffect, useRef, useState } from 'react';
import { MotionConfig, motion } from 'framer-motion';
import {
  Bookmark,
  Grid,
  Home,
  PanelLeft,
  Play,
  Radar,
  Search,
  Share,
  Terminal,
  ChevronsUpDown,
} from 'lucide-react';
import LandingView from './components/LandingView.jsx';
import InvestigationConsole from './components/InvestigationConsole.jsx';
import CaseStudiesGallery from './components/CaseStudiesGallery.jsx';
import ExportModal from './components/ExportModal.jsx';
import { CASE_STUDIES } from './data/cases.js';
import {
  USE_MOCK,
  streamDemoInvestigation,
  streamInvestigation,
} from './api/investigate.js';
import { ELASTIC_SPRING, SQUISH_BUTTON } from './utils/motion.js';

const PINNED_STORAGE_KEY = 'smartseek_pinned_event_ids_v1';

function loadInitialPinnedIds() {
  try {
    const raw = localStorage.getItem(PINNED_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return ['evt_2'];
}

export default function App() {
  const [route, setRoute] = useState('landing'); // 'landing' | 'console' | 'cases'
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);
  const [viewMode, setViewMode] = useState('timeline'); // 'list' | 'timeline' | '3d'

  const [activeCase, setActiveCase] = useState(CASE_STUDIES[0]);
  const [events, setEvents] = useState(CASE_STUDIES[0].events);
  const [traces, setTraces] = useState(CASE_STUDIES[0].traces);
  const [selectedEvent, setSelectedEvent] = useState(CASE_STUDIES[0].events[1] || CASE_STUDIES[0].events[0]);
  const [currentTime, setCurrentTime] = useState(42);
  const [queryInput, setQueryInput] = useState('');
  const [pinnedIds, setPinnedIds] = useState(loadInitialPinnedIds);

  const [isStreaming, setIsStreaming] = useState(false);
  const [streamError, setStreamError] = useState(null);
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState(null);
  const abortRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(pinnedIds));
    } catch {
      // ignore quota errors
    }
  }, [pinnedIds]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (uploadedVideoUrl) URL.revokeObjectURL(uploadedVideoUrl);
    };
  }, [uploadedVideoUrl]);

  const handleTogglePin = (eventId) => {
    setPinnedIds((prev) =>
      prev.includes(eventId) ? prev.filter((id) => id !== eventId) : [...prev, eventId]
    );
  };

  const handleLaunchCase = (caseStudy) => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setStreamError(null);
    setActiveCase(caseStudy);
    setEvents(caseStudy.events);
    setTraces(caseStudy.traces);
    const focus = caseStudy.events.find((e) => e.severity === 3) || caseStudy.events[0];
    setSelectedEvent(focus);
    setCurrentTime(focus ? focus.seconds : 0);
    setRoute('console');
    setViewMode('timeline');
    if (uploadedVideoUrl) {
      URL.revokeObjectURL(uploadedVideoUrl);
      setUploadedVideoUrl(null);
    }
  };

  const runStreamWithCallbacks = async (useMockOverride = USE_MOCK) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setRoute('console');
    setStreamError(null);
    setIsStreaming(true);
    setEvents([]);
    setTraces([]);
    setSelectedEvent(null);

    const collected = [];
    const onEvent = (msg) => {
      const ev = msg.data;
      collected.push(ev);
      setEvents([...collected]);
      if (collected.length === 1 || ev.severity === 3) {
        setSelectedEvent(ev);
        setCurrentTime(ev.seconds);
      }
    };
    const onTrace = (tr) => {
      setTraces((prev) => [...prev, tr]);
    };
    const onDone = (msg) => {
      setIsStreaming(false);
      if (msg?.usage && typeof msg.usage.tokens_used === 'number') {
        const used = msg.usage.tokens_used;
        const baseline =
          typeof msg.usage.static_estimate === 'number' && msg.usage.static_estimate > 0
            ? msg.usage.static_estimate
            : activeCase.tokensBaseline;
        const savingsPct = Math.max(0, Math.min(99, Math.round((1 - used / baseline) * 100)));
        setActiveCase((prev) => ({
          ...prev,
          tokensUsed: used,
          tokensBaseline: baseline,
          savingsPct,
        }));
      }
    };

    try {
      if (useMockOverride) {
        await streamDemoInvestigation({
          demoCase: activeCase,
          onEvent,
          onTrace,
          onDone,
          signal: controller.signal,
          delayMs: 380,
        });
      } else {
        await streamInvestigation({
          videoUrl: activeCase.videoUrl || uploadedVideoUrl || '',
          query: queryInput || activeCase.defaultPrompt,
          demoCase: activeCase,
          onEvent,
          onTrace,
          onDone,
          onError: (err) => {
            setStreamError({
              message: err.message || 'Backend connection error.',
              detail: err.body ? String(err.body).slice(0, 220) : '',
            });
            setIsStreaming(false);
          },
          signal: controller.signal,
          useMock: false,
        });
      }
    } catch {
      // handled cleanly via streamError banner
    } finally {
      if (abortRef.current === controller) setIsStreaming(false);
    }
  };

  const handleUploadFile = (file) => {
    if (uploadedVideoUrl) URL.revokeObjectURL(uploadedVideoUrl);
    const url = URL.createObjectURL(file);
    setUploadedVideoUrl(url);
    setActiveCase((prev) => ({
      ...prev,
      title: file.name,
      shortName: file.name,
      feedLabel: 'LOCAL UPLOAD',
    }));
    setRoute('console');
  };

  const pinnedEvents = events.filter((ev) => pinnedIds.includes(ev.id));

  const breadcrumbLabel =
    route === 'landing'
      ? '3D Spatial Overview'
      : route === 'cases'
      ? 'Case Studies'
      : activeCase.shortName || activeCase.title;

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen flex bg-background text-on-surface">
      {/* Collapsible Left Sidebar (240px) */}
      {sidebarOpen && (
        <aside
          aria-label="Primary Sidebar"
          className="no-print w-60 shrink-0 bg-surface border-r border-outline-variant flex flex-col justify-between p-4"
        >
          <div className="flex flex-col gap-4">
            {/* Brand */}
            <div className="flex items-center justify-between gap-2 px-1">
              <button
                type="button"
                onClick={() => setRoute('landing')}
                className="flex items-center gap-2 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect x="2" y="2" width="20" height="20" rx="6" fill="#111827" />
                  <path
                    d="M12 6L17 12L12 18L7 12L12 6Z"
                    stroke="#FFFFFF"
                    strokeWidth="1.75"
                    strokeLinejoin="round"
                  />
                  <circle cx="12" cy="12" r="2" fill="#4F46E5" />
                </svg>
                <span className="font-headline text-title-md text-on-surface tracking-tight">
                  SmartSeek
                </span>
              </button>
              <span className="px-2 py-0.5 rounded-full bg-surface-container border border-outline-variant font-mono text-mono-sm text-on-surface">
                v2.4
              </span>
            </div>

            {/* Workspace Pill */}
            <button
              type="button"
              onClick={() => setRoute('cases')}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded bg-surface-container-low border border-outline-variant hover:border-outline transition-colors text-left"
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-accent shrink-0" />
                <span className="font-body text-label-sm text-on-surface truncate">
                  Hackathon Demo
                </span>
              </span>
              <ChevronsUpDown className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />
            </button>

            {/* Nav links */}
            <nav aria-label="Workspace Sections" className="flex flex-col gap-1">
              {[
                { id: 'landing', label: 'Overview', icon: Home },
                { id: 'console', label: 'Investigations', icon: Radar },
                { id: 'cases', label: 'Case Studies', icon: Grid },
              ].map((item) => {
                const Icon = item.icon;
                const active = route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRoute(item.id)}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded transition-colors text-left ${
                      active
                        ? 'bg-surface-container text-on-surface border border-outline-variant'
                        : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface border border-transparent'
                    }`}
                  >
                    <Icon className={`w-[18px] h-[18px] ${active ? 'text-accent' : ''}`} />
                    <span className="font-body text-label-lg">{item.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setExportOpen(true)}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors text-left"
              >
                <span className="flex items-center gap-2.5">
                  <Bookmark className="w-[18px] h-[18px]" />
                  <span className="font-body text-label-lg">Saved Evidence</span>
                </span>
                <span className="px-1.5 py-0.5 rounded-full bg-surface-container font-mono text-[11px] text-on-surface-variant tabular-nums">
                  {pinnedEvents.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRoute('console');
                  setViewMode('timeline');
                  setTimeout(() => {
                    document.getElementById('trace-panel')?.scrollIntoView({ behavior: 'smooth' });
                  }, 50);
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors text-left"
              >
                <Terminal className="w-[18px] h-[18px]" />
                <span className="font-body text-label-lg">Agent Traces</span>
              </button>
            </nav>
          </div>

          {/* Bottom Token Meter + Load Demo */}
          <div className="flex flex-col gap-2 pt-4 border-t border-outline-variant">
            <div className="rounded-md bg-surface-container-low border border-outline-variant p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-body text-label-sm text-on-surface">Token Savings</span>
                <span className="font-mono text-mono-sm text-on-severity-routine-container tabular-nums">
                  {activeCase.savingsPct}% Saved
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden">
                <div
                  className="h-full rounded-full bg-severity-routine transition-all duration-300"
                  style={{ width: `${activeCase.savingsPct}%` }}
                />
              </div>
              <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                {activeCase.tokensUsed.toLocaleString()} / {activeCase.tokensBaseline.toLocaleString()} tokens
              </span>
            </div>

            <motion.button
              {...SQUISH_BUTTON}
              type="button"
              onClick={() => runStreamWithCallbacks(true)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-surface border border-outline-variant text-on-surface hover:bg-surface-container transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              <span className="font-body text-label-lg">Load Demo</span>
            </motion.button>
          </div>
        </aside>
      )}

      {/* Right Main Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Header Bar (56px) */}
        <header className="no-print sticky top-0 z-20 h-14 bg-surface/95 backdrop-blur-sm border-b border-outline-variant px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen((o) => !o)}
              aria-label="Toggle sidebar"
              className="w-8 h-8 rounded flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
            >
              <PanelLeft className="w-[18px] h-[18px]" />
            </button>
            <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-body-md font-body min-w-0">
              <button
                type="button"
                onClick={() => setRoute('landing')}
                className="text-on-surface-variant hover:text-on-surface transition-colors"
              >
                SmartSeek
              </button>
              <span className="text-on-surface-variant">/</span>
              <span className="font-body text-label-lg text-on-surface truncate">
                {breadcrumbLabel}
              </span>
            </nav>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runStreamWithCallbacks(USE_MOCK);
            }}
            className="flex-1 max-w-xl flex items-center gap-2"
          >
            <div className="flex-1 flex items-center gap-2 px-3 py-1.5 rounded bg-surface-container-low border border-outline-variant focus-within:border-accent focus-within:ring-1 focus-within:ring-accent">
              <Search className="w-4 h-4 text-on-surface-variant shrink-0" />
              <input
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Ask Gemini to find a moment..."
                aria-label="Ask Gemini to find a moment"
                className="w-full bg-transparent border-0 p-0 text-body-md font-body text-on-surface placeholder:text-on-surface-variant focus:outline-none"
              />
              <kbd className="hidden md:inline-block px-1.5 py-0.5 rounded-sm bg-surface border border-outline-variant font-mono text-[11px] text-on-surface-variant shrink-0">
                Cmd+K
              </kbd>
            </div>
            <motion.button
              {...SQUISH_BUTTON}
              type="submit"
              className="px-3.5 py-1.5 rounded bg-primary text-on-primary hover:bg-primary-container font-body text-label-lg transition-colors shrink-0"
            >
              {isStreaming ? 'Scanning…' : 'Run Investigation'}
            </motion.button>
          </form>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-severity-routine-container text-on-severity-routine-container">
              <span className="w-1.5 h-1.5 rounded-full bg-severity-routine" />
              <span className="font-body text-label-sm">
                {USE_MOCK ? 'Mock SSE' : 'Live SSE'}
              </span>
            </span>

            <motion.button
              {...SQUISH_BUTTON}
              type="button"
              onClick={() => setExportOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface border border-outline-variant text-on-surface hover:bg-surface-container font-body text-label-lg transition-colors"
            >
              <Share className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Export Report</span>
            </motion.button>

            {route === 'console' && (
              <div
                className="hidden lg:flex items-center rounded bg-surface-container p-0.5 border border-outline-variant"
                role="group"
                aria-label="View switcher"
              >
                {[
                  { id: 'list', label: 'List' },
                  { id: 'timeline', label: 'Timeline' },
                  { id: '3d', label: '3D View' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setViewMode(m.id)}
                    className={`relative px-2.5 py-1 rounded-sm text-label-sm font-body transition-colors ${
                      viewMode === m.id
                        ? 'text-on-surface'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {viewMode === m.id && (
                      <motion.span
                        layoutId="console-view-switcher"
                        transition={ELASTIC_SPRING}
                        className="absolute inset-0 rounded-sm bg-surface shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{m.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </header>

        {/* View Content */}
        {route === 'landing' && (
          <LandingView
            activeCase={activeCase}
            selectedEvent={selectedEvent}
            onSelectEvent={(ev) => {
              setSelectedEvent(ev);
              setCurrentTime(ev.seconds);
            }}
            currentTime={currentTime}
            onAnalyzeVideo={() => setRoute('console')}
            onExploreCases={() => setRoute('cases')}
          />
        )}

        {route === 'cases' && (
          <CaseStudiesGallery onLaunchCase={handleLaunchCase} />
        )}

        {route === 'console' && (
          <InvestigationConsole
            activeCase={activeCase}
            events={events}
            traces={traces}
            selectedEvent={selectedEvent}
            onSelectEvent={(ev) => setSelectedEvent(ev)}
            currentTime={currentTime}
            setCurrentTime={setCurrentTime}
            pinnedIds={pinnedIds}
            onTogglePin={handleTogglePin}
            viewMode={viewMode}
            isStreaming={isStreaming}
            streamError={streamError}
            onDismissError={() => setStreamError(null)}
            onLoadDemo={() => runStreamWithCallbacks(true)}
            uploadedVideoUrl={uploadedVideoUrl}
            onUploadFile={handleUploadFile}
          />
        )}
      </div>

      {/* Export Evidence Report Modal */}
      <ExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        activeCase={activeCase}
        pinnedEvents={pinnedEvents}
      />
    </div>
    </MotionConfig>
  );
}
