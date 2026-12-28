import React from 'react';
import { Box, ScanEye, ShieldCheck } from 'lucide-react';

const STEPS = [
  {
    number: '01',
    title: 'Coarse Temporal Skip',
    icon: ScanEye,
    description:
      'Gemini Helium glances across hours of footage at minimal frame density, discarding static or irrelevant spans without decoding redundant tokens.',
    tag: 'Gemini Helium',
  },
  {
    number: '02',
    title: 'Agentic Zoom & Verify',
    icon: ShieldCheck,
    description:
      'When motion, audio, or object cues match your query, the agent triggers high-resolution zoom windows and Gemini Decision-2 classifies severity.',
    tag: 'Decision-2',
  },
  {
    number: '03',
    title: 'Spatial 3D Evidence Map',
    icon: Box,
    description:
      'Every verified moment is projected onto an interactive 3D timeline ribbon so investigators can orbit, compare clusters, and jump to exact timestamps.',
    tag: 'Three.js / R3F',
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-16 sm:py-24 px-4 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="glass-card-lg rounded-[36px] p-8 sm:p-12">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-[11px] font-semibold tracking-[0.09em] uppercase text-slate-400">
              How It Works
            </span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0F172A]">
              From raw footage to 3D clarity
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#64748B]">
              Traditional video pipelines burn tokens linearly on empty frames. SmartSeek allocates compute only where evidence lives.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.number}
                  className="rounded-3xl bg-white/75 border border-slate-200/80 p-6 flex flex-col justify-between shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <span className="w-11 h-11 rounded-2xl bg-[#0F172A] text-white flex items-center justify-center shadow-sm">
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="text-xs font-bold tracking-widest text-slate-300 tabular-nums">
                        {step.number}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#0F172A]">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                      {step.description}
                    </p>
                  </div>

                  <div className="mt-6">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200/70 text-[11px] font-semibold text-slate-600">
                      {step.tag}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
