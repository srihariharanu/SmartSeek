import React from 'react';
import { ArrowUpRight, Layers, TrendingDown } from 'lucide-react';
import { CASE_STUDIES, SEVERITY_META, formatTime } from '../data/cases.js';

export default function CaseStudies({ activeCaseId, onSelectCase }) {
  return (
    <section id="cases" className="py-16 sm:py-24 px-4 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.09em] uppercase text-slate-400">
            <Layers className="w-3.5 h-3.5" />
            Explore Case Studies
          </span>
          <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0F172A]">
            Built for real-world video feeds
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#64748B]">
            Select any scenario to load its mapped 3D spatial timeline, agentic token metrics, and verified event cards instantly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {CASE_STUDIES.map((cs) => {
            const isSelected = cs.id === activeCaseId;
            const criticalCount = cs.events.filter((e) => e.severity === 'critical').length;
            const moderateCount = cs.events.filter((e) => e.severity === 'moderate').length;
            const routineCount = cs.events.filter((e) => e.severity === 'routine').length;

            return (
              <button
                key={cs.id}
                type="button"
                onClick={() => onSelectCase(cs)}
                className={`group text-left glass-card-lg rounded-3xl p-5 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 ${
                  isSelected
                    ? 'ring-2 ring-[#0F172A] border-slate-900/20'
                    : 'hover:border-slate-300/90'
                }`}
              >
                <div>
                  {/* Mini visual ribbon preview header */}
                  <div
                    className={`relative h-28 rounded-2xl bg-gradient-to-br ${cs.accentGradient} border border-slate-200/70 p-4 flex flex-col justify-between overflow-hidden`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full bg-white/85 border border-slate-200/80 text-[10px] font-semibold tracking-wider uppercase text-slate-600">
                        {cs.category}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                        {formatTime(cs.duration)}
                      </span>
                    </div>

                    {/* Stylized miniature 3D-inspired bar timeline */}
                    <div className="flex items-end gap-1.5 h-10">
                      {Array.from({ length: 18 }).map((_, i) => {
                        const pct = i / 17;
                        const matching = cs.events.find(
                          (ev) => pct >= ev.start / cs.duration && pct <= ev.end / cs.duration
                        );
                        const height = matching
                          ? matching.severity === 'critical'
                            ? '100%'
                            : matching.severity === 'moderate'
                            ? '68%'
                            : '42%'
                          : '18%';
                        const color = matching
                          ? SEVERITY_META[matching.severity].color
                          : '#cbd5e1';
                        return (
                          <span
                            key={i}
                            className="flex-1 rounded-full transition-all"
                            style={{
                              height,
                              backgroundColor: color,
                              opacity: matching ? 0.9 : 0.45,
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>

                  <h3 className="mt-4 text-base font-semibold tracking-tight text-[#0F172A] group-hover:text-slate-700 transition-colors">
                    {cs.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                    {cs.subtitle}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-200/70 flex items-center justify-between">
                  <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600">
                    <span className="inline-flex items-center gap-1 text-emerald-600">
                      <TrendingDown className="w-3.5 h-3.5" />
                      {cs.savingsPct}% saved
                    </span>
                    <span className="flex items-center gap-1.5 text-slate-400">
                      {criticalCount > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-red-600">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                          {criticalCount}
                        </span>
                      )}
                      {moderateCount > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-amber-600">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          {moderateCount}
                        </span>
                      )}
                      {routineCount > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-emerald-600">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          {routineCount}
                        </span>
                      )}
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F172A]">
                    {isSelected ? 'Loaded' : 'Inspect'}
                    <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
