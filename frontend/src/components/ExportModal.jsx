import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { SEVERITY_META, severityKeyFromValue } from '../data/cases.js';
import { ELASTIC_SPRING, GENTLE_SETTLE, SQUISH_BUTTON } from '../utils/motion.js';

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function ExportModal({
  isOpen,
  onClose,
  activeCase,
  pinnedEvents = [],
}) {
  const [feedback, setFeedback] = useState('');

  const sortedPinned = [...pinnedEvents].sort((a, b) => (a.seconds || 0) - (b.seconds || 0));

  const handleDownloadJson = () => {
    const bundle = {
      report_title: `SmartSeek Evidence Report — ${activeCase.title}`,
      generated_at: new Date().toISOString(),
      case_id: activeCase.id,
      usage: {
        tokens_used: activeCase.tokensUsed,
        static_estimate: activeCase.tokensBaseline,
        savings_pct: activeCase.savingsPct,
      },
      pinned_events: sortedPinned.map((ev) => ({
        id: ev.id,
        seconds: ev.seconds,
        timestamp: ev.timestamp,
        label: ev.label,
        severity: ev.severity,
        event_type: ev.event_type,
        is_real_match: ev.is_real_match,
      })),
    };
    downloadFile(
      `smartseek-report-${activeCase.id}.json`,
      JSON.stringify(bundle, null, 2),
      'application/json'
    );
    setFeedback('JSON evidence bundle downloaded.');
  };

  const handleDownloadMarkdown = () => {
    const lines = [
      `# SmartSeek Evidence Report`,
      ``,
      `- **Case:** ${activeCase.title}`,
      `- **Generated:** ${new Date().toISOString()}`,
      `- **Tokens Used:** ${activeCase.tokensUsed.toLocaleString()} / ${activeCase.tokensBaseline.toLocaleString()} (${activeCase.savingsPct}% saved)`,
      `- **Pinned Moments:** ${sortedPinned.length}`,
      ``,
      `## Chronological Findings`,
      ``,
      ...sortedPinned.map((ev) => {
        const meta = SEVERITY_META[severityKeyFromValue(ev.severity)];
        return `- **\`${ev.timestamp}\`** [${meta.label}] (${Math.round(
          (ev.is_real_match || 0.9) * 100
        )}% match) — ${ev.label}`;
      }),
      ``,
    ];
    downloadFile(
      `smartseek-report-${activeCase.id}.md`,
      lines.join('\n'),
      'text/markdown'
    );
    setFeedback('Markdown report downloaded.');
  };

  const handlePrintPdf = () => {
    setFeedback('Opening browser print dialog for PDF export…');
    window.print();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="print-modal-shell fixed inset-0 z-50 flex items-center justify-center p-4 lg:p-6">
          {/* Dimmed backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={GENTLE_SETTLE}
            className="no-print fixed inset-0 bg-primary/25 backdrop-blur-sm"
            aria-hidden="true"
            onClick={onClose}
          />

          {/* Centered SaaS Export Modal */}
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-modal-title"
            initial={{ opacity: 0, scale: 0.92, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={ELASTIC_SPRING}
            className="print-modal-card relative z-10 w-full max-w-2xl bg-surface border border-outline-variant rounded-md shadow-xl p-6 flex flex-col gap-4"
          >
        <header className="flex items-center justify-between gap-4 pb-4 border-b border-outline-variant">
          <div>
            <h1 id="export-modal-title" className="font-headline text-headline-md text-on-surface">
              Export Evidence Report
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              {activeCase.title} • Gemini Helium &amp; Decision-2
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="no-print w-8 h-8 rounded border border-outline-variant bg-surface text-on-surface-variant hover:bg-surface-container hover:text-on-surface flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* 3-Stat Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="bg-surface-container-low border border-outline-variant rounded p-3">
            <span className="font-body text-label-sm text-on-surface-variant block">
              Pinned Moments
            </span>
            <span className="font-headline text-title-md text-on-surface tabular-nums">
              {sortedPinned.length} {sortedPinned.length === 1 ? 'Moment' : 'Moments'}
            </span>
          </div>
          <div className="bg-surface-container-low border border-outline-variant rounded p-3">
            <span className="font-body text-label-sm text-on-surface-variant block">
              Tokens vs. Static 1 FPS
            </span>
            <span className="font-mono text-mono-md text-on-surface tabular-nums">
              {activeCase.tokensUsed.toLocaleString()} / {activeCase.tokensBaseline.toLocaleString()}
            </span>
          </div>
          <div className="bg-surface-container-low border border-outline-variant rounded p-3">
            <span className="font-body text-label-sm text-on-surface-variant block">
              Agentic Efficiency
            </span>
            <span className="font-headline text-title-md text-on-severity-routine-container tabular-nums">
              {activeCase.savingsPct}% Saved
            </span>
          </div>
        </div>

        {/* Printable Document Preview */}
        <div className="bg-surface-container-low border border-outline-variant rounded p-4 flex flex-col gap-2">
          <div className="flex items-center justify-between pb-1.5 border-b border-outline-variant">
            <span className="font-body text-label-sm text-on-surface">
              Printable Document Preview
            </span>
            <span className="font-mono text-mono-sm text-on-surface-variant">
              SORTED CHRONOLOGICALLY
            </span>
          </div>

          {sortedPinned.length === 0 ? (
            <p className="text-body-md text-on-surface-variant py-4 text-center">
              No moments pinned yet. Click <strong>Pin</strong> on any card in the Evidence Case Board to include it here.
            </p>
          ) : (
            <div className="flex flex-col gap-2 max-h-60 overflow-y-auto subtle-scroll pr-1">
              {sortedPinned.map((ev) => {
                const sevKey = severityKeyFromValue(ev.severity);
                const meta = SEVERITY_META[sevKey];
                return (
                  <div
                    key={ev.id}
                    className="flex items-start gap-2 bg-surface border border-outline-variant rounded p-2.5"
                  >
                    <span
                      className={`font-mono text-mono-sm text-on-surface px-2 py-0.5 rounded-sm tabular-nums shrink-0 ${
                        sevKey === 'critical' ? 'bg-accent-container' : 'bg-surface-container'
                      }`}
                    >
                      {ev.timestamp}
                    </span>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full shrink-0 font-body text-label-sm ${meta.bgClass} ${meta.textClass}`}
                    >
                      {meta.label}
                    </span>
                    <p className="font-body text-body-md text-on-surface flex-1">{ev.label}</p>
                    <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums shrink-0">
                      {Math.round((ev.is_real_match || 0.9) * 100)}%
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Action Buttons */}
        <footer className="no-print flex flex-wrap items-center justify-end gap-2 pt-1">
          <motion.button
            {...SQUISH_BUTTON}
            type="button"
            onClick={handleDownloadJson}
            className="px-3.5 py-2 rounded border border-outline-variant bg-surface text-on-surface hover:bg-surface-container font-body text-label-lg transition-colors"
          >
            Download JSON
          </motion.button>
          <motion.button
            {...SQUISH_BUTTON}
            type="button"
            onClick={handleDownloadMarkdown}
            className="px-3.5 py-2 rounded border border-outline-variant bg-surface text-on-surface hover:bg-surface-container font-body text-label-lg transition-colors"
          >
            Download Markdown
          </motion.button>
          <motion.button
            {...SQUISH_BUTTON}
            type="button"
            onClick={handlePrintPdf}
            className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-body text-label-lg transition-colors"
          >
            Print / Save PDF
          </motion.button>
        </footer>

        {feedback && (
          <motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={ELASTIC_SPRING}
            className="no-print font-mono text-mono-sm text-on-surface-variant text-right"
          >
            {feedback}
          </motion.p>
        )}
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  );
}
