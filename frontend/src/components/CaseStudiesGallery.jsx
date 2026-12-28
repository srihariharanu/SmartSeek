import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CASE_STUDIES, severityKeyFromValue } from '../data/cases.js';
import {
  ELASTIC_SPRING,
  RUBBER_CARD_PROPS,
  SQUISH_BUTTON,
} from '../utils/motion.js';

const FILTERS = [
  { id: 'all', label: 'All Feeds' },
  { id: 'dashcam', label: 'Dashcam' },
  { id: 'cctv', label: 'CCTV' },
  { id: 'lecture', label: 'Lectures' },
  { id: 'sports', label: 'Sports' },
];

export default function CaseStudiesGallery({ onLaunchCase }) {
  const [filter, setFilter] = useState('all');

  const visibleCases =
    filter === 'all' ? CASE_STUDIES : CASE_STUDIES.filter((cs) => cs.category === filter);

  return (
    <main className="flex-1 w-full max-w-7xl mx-auto p-6 flex flex-col gap-6">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Explore Case Studies
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Pre-indexed feeds demonstrating Gemini Helium &amp; Decision-2 token savings.
          </p>
        </div>

        {/* Shared-element sliding liquid filter pills */}
        <div
          className="flex flex-wrap items-center gap-1 p-1 rounded-full bg-surface-container border border-outline-variant"
          role="tablist"
          aria-label="Feed categories"
        >
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(f.id)}
                className={`relative px-3.5 py-1.5 rounded-full font-body text-label-sm transition-colors ${
                  active ? 'text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="case-category-pill"
                    transition={ELASTIC_SPRING}
                    className="absolute inset-0 rounded-full bg-primary shadow-sm"
                  />
                )}
                <span className="relative z-10">{f.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {visibleCases.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={ELASTIC_SPRING}
          className="bg-surface border border-outline-variant rounded-md p-12 text-center"
        >
          <p className="text-title-md text-on-surface">No feeds in this category yet</p>
          <p className="text-body-md text-on-surface-variant mt-1">
            Switch back to All Feeds or analyze a custom video in the Console.
          </p>
        </motion.div>
      ) : (
        <section
          aria-label="Case Study Cards"
          className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch"
        >
          {visibleCases.map((cs) => {
            const crit = cs.events.filter((e) => severityKeyFromValue(e.severity) === 'critical').length;
            const mod = cs.events.filter((e) => severityKeyFromValue(e.severity) === 'moderate').length;
            const rout = cs.events.filter((e) => severityKeyFromValue(e.severity) === 'routine').length;

            return (
              <motion.article
                key={cs.id}
                layout
                {...RUBBER_CARD_PROPS}
                className="bg-surface border border-outline-variant rounded-md p-4 hover:shadow-sm flex flex-col justify-between gap-4 h-full cursor-grab active:cursor-grabbing"
              >
                <div className="flex flex-col gap-2">
                  <div className="relative rounded overflow-hidden aspect-video border border-outline-variant">
                    <img
                      src={cs.thumbnail}
                      alt={cs.title}
                      draggable="false"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-primary/80 to-transparent pointer-events-none" />
                    <div className="absolute inset-x-2.5 bottom-2 flex items-center justify-between">
                      <span className="font-mono text-mono-sm text-on-primary tabular-nums">
                        {cs.categoryLabel} • {cs.durationLabel}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-severity-routine-container text-on-severity-routine-container font-mono text-mono-sm tabular-nums">
                        {cs.savingsPct}% saved
                      </span>
                    </div>
                  </div>

                  <h2 className="font-headline text-title-md text-on-surface mt-1">
                    {cs.title}
                  </h2>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {crit > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-severity-critical-container text-on-severity-critical-container font-body text-label-sm">
                        <span className="w-1.5 h-1.5 rounded-full bg-severity-critical" />
                        {crit} Critical
                      </span>
                    )}
                    {mod > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-severity-moderate-container text-on-severity-moderate-container font-body text-label-sm">
                        <span className="w-1.5 h-1.5 rounded-full bg-severity-moderate" />
                        {mod} Moderate
                      </span>
                    )}
                    {rout > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-severity-routine-container text-on-severity-routine-container font-body text-label-sm">
                        <span className="w-1.5 h-1.5 rounded-full bg-severity-routine" />
                        {rout} Routine
                      </span>
                    )}
                  </div>
                </div>

                <motion.button
                  {...SQUISH_BUTTON}
                  type="button"
                  onClick={() => onLaunchCase(cs)}
                  className="w-full inline-flex items-center justify-center px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-body text-label-lg transition-colors"
                >
                  Launch in Console →
                </motion.button>
              </motion.article>
            );
          })}
        </section>
      )}
    </main>
  );
}
