import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { CoachPositionItem } from '../types';

interface TrainCoachDiagramProps {
  coaches: CoachPositionItem[];
  highlightCoach?: string;
  trainNumber?: string;
  compact?: boolean;
}

interface CoachClassGroup {
  key: string;
  label: string;
  color: string;
  pillBg: string;
  codes: string[];
}

interface CoachStyle {
  bandColor: string;
  windowTint: string;
  label: string;
  shortGroup: string;
}

function classifyCoach(item: CoachPositionItem): CoachStyle {
  const code = (item.number || item.type || '').toUpperCase();
  const cls = (item.coachClass || item.coachType || item.type || '').toUpperCase();

  if (code.includes('ENG') || code.includes('LOCO') || cls.includes('LOCO')) {
    return { bandColor: '#1D4ED8', windowTint: '#0F172A', label: 'Lead Aero Nose', shortGroup: 'ENG' };
  }
  if (code.startsWith('H') || cls.includes('1AC') || cls === '1A') {
    return { bandColor: '#991B1B', windowTint: '#1E293B', label: '1st AC (1A)', shortGroup: '1AC' };
  }
  if (code.startsWith('A') || cls.includes('2AC') || cls === '2A') {
    return { bandColor: '#1E40AF', windowTint: '#1E293B', label: '2nd AC (2A)', shortGroup: '2AC' };
  }
  if (code.startsWith('B') || code.startsWith('M') || cls.includes('3AC') || cls.includes('3E') || cls === '3A') {
    return {
      bandColor: '#0284C7',
      windowTint: '#0F172A',
      label: code.startsWith('M') ? '3AC Economy (3E)' : '3rd AC (3A)',
      shortGroup: '3AC',
    };
  }
  if ((code.startsWith('C') || code.startsWith('E')) && !code.startsWith('EOG')) {
    return {
      bandColor: '#1D4ED8',
      windowTint: '#0F172A',
      label: code.startsWith('E') ? 'Exec Chair (EC)' : 'Chair Car (CC)',
      shortGroup: code.startsWith('E') ? 'EC' : 'CC',
    };
  }
  if (code.startsWith('S') && !code.startsWith('SLR')) {
    return { bandColor: '#B45309', windowTint: '#1E293B', label: 'Sleeper (SL)', shortGroup: 'SL' };
  }
  if (code.startsWith('PC') || cls.includes('PANTRY')) {
    return { bandColor: '#C2410C', windowTint: '#1E293B', label: 'Pantry Car', shortGroup: 'PC' };
  }
  if (code.startsWith('SLR') || code.startsWith('EOG') || code.startsWith('VP') || code.startsWith('LPR')) {
    return {
      bandColor: '#475569',
      windowTint: '#334155',
      label: code.startsWith('EOG') ? 'Power Car' : 'Luggage / Guard',
      shortGroup: 'SLR',
    };
  }
  return { bandColor: '#15803D', windowTint: '#1E293B', label: 'General (GEN)', shortGroup: 'GEN' };
}

export const TrainCoachDiagram: React.FC<TrainCoachDiagramProps> = ({
  coaches,
  highlightCoach,
  compact = false,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const normalizedHighlight = highlightCoach?.trim().toUpperCase();

  const initialIdx = useMemo(() => {
    if (!coaches || coaches.length === 0) return 0;
    if (normalizedHighlight) {
      const idx = coaches.findIndex((c) => (c.number || '').toUpperCase() === normalizedHighlight);
      if (idx >= 0) return idx;
    }
    const passengerIdx = coaches.findIndex(
      (c) => !['ENG', 'EOG', 'SLR', 'LPR', 'VP'].includes((c.type || '').toUpperCase())
    );
    return passengerIdx >= 0 ? passengerIdx : 0;
  }, [coaches, normalizedHighlight]);

  const [selectedIdx, setSelectedIdx] = useState<number>(initialIdx);

  useEffect(() => {
    setSelectedIdx(initialIdx);
  }, [initialIdx]);

  useEffect(() => {
    if (!scrollRef.current) return;
    const el = scrollRef.current.querySelector(`[data-coach-idx="${selectedIdx}"]`) as HTMLElement | null;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [selectedIdx, coaches]);

  // Order-preserving Coach Class Summary Zones shown cleanly above the Vande Bharat train ("General yahan, Sleeper yahan, 3AC yahan...")
  const coachZoneSummary: CoachClassGroup[] = useMemo(() => {
    const groups: CoachClassGroup[] = [];
    coaches.forEach((c) => {
      const style = classifyCoach(c);
      const code = (c.number || c.type || '').toUpperCase();
      if (!code || style.shortGroup === 'ENG') return;
      const last = groups[groups.length - 1];
      if (last && last.key === style.shortGroup) {
        last.codes.push(code);
      } else {
        groups.push({
          key: style.shortGroup,
          label: style.shortGroup,
          color: style.bandColor,
          pillBg: '#FFFFFF',
          codes: [code],
        });
      }
    });
    return groups;
  }, [coaches]);

  if (!coaches || coaches.length === 0) return null;

  const firstCode = (coaches[0]?.number || coaches[0]?.type || '').toUpperCase();
  const hasLeadEngine = firstCode.includes('ENG') || firstCode.includes('LOCO');
  const activeCoach = coaches[selectedIdx] || coaches[0];
  const activeStyle = classifyCoach(activeCoach);
  const activeCoachCode = (activeCoach.number || activeCoach.type || '').toUpperCase();
  const activeBogieNumber = hasLeadEngine ? selectedIdx : selectedIdx + 1;

  return (
    <div className="w-full select-none space-y-2.5">
      {/* Zone Sequence Bar Above Train: Clearly shows where General, Sleeper, 3AC, 2AC sit! */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {coachZoneSummary.map((z, idx) => {
          const rangeText =
            z.codes.length > 1
              ? `${z.codes[0]}–${z.codes[z.codes.length - 1]}`
              : z.codes[0];
          return (
            <button
              key={`${z.key}-${idx}`}
              type="button"
              onClick={() => {
                const targetIdx = coaches.findIndex(
                  (c) => (c.number || c.type || '').toUpperCase() === z.codes[0]
                );
                if (targetIdx >= 0) setSelectedIdx(targetIdx);
              }}
              className="shrink-0 inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-50 border border-slate-200/90 text-[10px] font-black text-slate-700 cursor-pointer hover:border-blue-400"
            >
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: z.color }} />
              <span>
                {z.label} ({rangeText})
              </span>
            </button>
          );
        })}
      </div>

      {/* Direction Guide */}
      <div className="flex items-center justify-between text-[10px] font-extrabold text-slate-500">
        <span className="inline-flex items-center gap-1 text-[#1D4ED8]">
          <span>←</span> Engine Nose
        </span>
        <span className="text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
          {coaches.length} Coaches • Swipe Rake →
        </span>
        <span>Rear Guard →</span>
      </div>

      {/* Authentic Vande Bharat Express Streamlined White & Blue Train Rake */}
      <div ref={scrollRef} className="w-full overflow-x-auto no-scrollbar pb-3 pt-2">
        <div className="inline-flex items-end min-w-full px-1.5 relative">
          {/* Indian Railways Concrete Sleeper + Dual Steel Rail Ballast Track */}
          <div className="absolute left-0 right-0 bottom-[3px] h-[3.5px] bg-gradient-to-r from-slate-500 via-slate-600 to-slate-500 rounded-full" />
          <div
            className="absolute left-0 right-0 bottom-0 h-[4px] opacity-65"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, #334155 0px, #334155 6px, transparent 6px, transparent 12px)',
            }}
          />

          {/* Iconic Aerodynamic Bullet-Nose Vande Bharat Lead Driving Car */}
          {!hasLeadEngine && (
            <div className="inline-flex items-end shrink-0 relative z-10">
              <div className="flex flex-col items-center">
                <span className="mb-1 text-[9px] font-black text-white bg-[#1D4ED8] px-2 py-0.5 rounded-full uppercase tracking-wide shadow-2xs">
                  Engine
                </span>
                <svg
                  width={compact ? 86 : 98}
                  height={compact ? 48 : 54}
                  viewBox="0 0 98 56"
                  fill="none"
                >
                  <defs>
                    <linearGradient id="vbNoseBody" x1="0" y1="10" x2="0" y2="45" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="72%" stopColor="#F1F5F9" />
                      <stop offset="100%" stopColor="#CBD5E1" />
                    </linearGradient>
                  </defs>
                  {/* Rooftop HVAC Pod & Antenna */}
                  <rect x="52" y="6.5" width="26" height="4.5" rx="2.2" fill="#94A3B8" stroke="#64748B" strokeWidth="0.7" />
                  <line x1="47" y1="10" x2="47" y2="5.5" stroke="#64748B" strokeWidth="1.2" strokeLinecap="round" />
                  {/* Vande Bharat Streamlined Sloped Aero Body */}
                  <path
                    d="M3 40 C8 26 22 11 40 10 H94 C95.8 10 96.5 11.2 96.5 13 V42 C96.5 43.8 95.5 45 94 45 H7 C3.6 45 2 42.8 3 40 Z"
                    fill="url(#vbNoseBody)"
                    stroke="#64748B"
                    strokeWidth="1.25"
                  />
                  {/* Aerodynamic Cobalt Blue Mask + Flame Orange Cheek Accent + LED Beam */}
                  <path
                    d="M4.2 38 C11 27 21 19 33 15 H55 L44 33.5 H96 V40.5 H7.5 C4.5 40.5 3.6 39 4.2 38 Z"
                    fill="#1D4ED8"
                  />
                  <path d="M12 37.5 H46 L42 40.5 H10 Z" fill="#F97316" opacity="0.92" />
                  <ellipse cx="10" cy="35" rx="3" ry="1.8" fill="#FEF08A" />
                  <ellipse cx="10" cy="35" rx="1.6" ry="0.9" fill="#FFFFFF" />
                  {/* Wraparound Smoked Windshield + Driver & Door Glass */}
                  <path d="M19 23.5 L34 14 H45 L36 24.5 Z" fill="#0F172A" />
                  <path d="M23 21.5 L33 15.2 H36.5 L28 22 Z" fill="#7DD3FC" opacity="0.45" />
                  <rect x="51" y="15.5" width="38" height="11" rx="2" fill="#0F172A" />
                  <rect x="53.5" y="17.2" width="10" height="7.5" rx="1" fill="#38BDF8" opacity="0.28" />
                  <rect x="66.5" y="17.2" width="10" height="7.5" rx="1" fill="#38BDF8" opacity="0.28" />
                  <rect x="81" y="17" width="6" height="15" rx="1" fill="#CBD5E1" stroke="#94A3B8" strokeWidth="0.7" />
                  {/* Lower Apron Skirt & Steel Bogie Wheels */}
                  <rect x="10" y="41" width="84" height="4" rx="1" fill="#334155" />
                  <circle cx="24" cy="49" r="4.2" fill="#0F172A" stroke="#94A3B8" strokeWidth="1" />
                  <circle cx="24" cy="49" r="1.6" fill="#64748B" />
                  <circle cx="36" cy="49" r="4.2" fill="#0F172A" stroke="#94A3B8" strokeWidth="1" />
                  <circle cx="36" cy="49" r="1.6" fill="#64748B" />
                  <circle cx="74" cy="49" r="4.2" fill="#0F172A" stroke="#94A3B8" strokeWidth="1" />
                  <circle cx="74" cy="49" r="1.6" fill="#64748B" />
                  <circle cx="86" cy="49" r="4.2" fill="#0F172A" stroke="#94A3B8" strokeWidth="1" />
                  <circle cx="86" cy="49" r="1.6" fill="#64748B" />
                </svg>
              </div>
              {/* Sealed Corrugated Inter-Coach Gangway */}
              <div className="w-[4.5px] h-[31px] bg-[#1E293B] mb-[11px] rounded-xs shrink-0 border-y border-slate-500" />
            </div>
          )}

          {coaches.map((c, idx) => {
            const label = (c.number || c.type || `${idx + 1}`).toUpperCase();
            const isMatched = Boolean(normalizedHighlight) && label === normalizedHighlight;
            const isSelected = selectedIdx === idx;
            const style = classifyCoach(c);
            const bogieSeq = hasLeadEngine ? idx : idx + 1;
            const showPantograph = idx === 1 || idx === coaches.length - 2;
            const bodyGradId = `vbCoachGrad-${idx}`;

            return (
              <div
                key={`${label}-${idx}`}
                data-coach-idx={idx}
                className="inline-flex items-end shrink-0 relative z-10"
              >
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setSelectedIdx(idx)}
                  className="flex flex-col items-center cursor-pointer focus:outline-none"
                >
                  {/* Position Sequence Index / YOUR COACH Tag Above Bogie */}
                  <span
                    className={`mb-1 text-[9px] font-black leading-none px-2 py-0.5 rounded-full shadow-2xs ${
                      isMatched
                        ? 'bg-[#0C831F] text-white ring-2 ring-[#4ADE80]/45'
                        : isSelected
                        ? 'bg-[#1D4ED8] text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {isMatched ? '★ YOU' : `#${bogieSeq}`}
                  </span>

                  {/* Realistic Layered SVG Vande Bharat Streamlined Passenger Coach */}
                  <svg
                    width={compact ? 70 : 80}
                    height={compact ? 48 : 54}
                    viewBox="0 0 82 56"
                    fill="none"
                    className={
                      isMatched
                        ? 'drop-shadow-[0_6px_12px_rgba(12,131,31,0.34)]'
                        : isSelected
                        ? 'drop-shadow-[0_6px_10px_rgba(29,78,216,0.28)]'
                        : ''
                    }
                  >
                    <defs>
                      <linearGradient id={bodyGradId} x1="0" y1="10" x2="0" y2="45" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#FFFFFF" />
                        <stop offset="76%" stopColor="#F8FAFC" />
                        <stop offset="100%" stopColor="#CBD5E1" />
                      </linearGradient>
                    </defs>

                    {/* Folded Overhead Electric Pantograph on Trailer Motor Coaches */}
                    {showPantograph ? (
                      <g stroke="#475569" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="25" y1="2.5" x2="57" y2="2.5" stroke="#1E293B" strokeWidth="1.6" />
                        <path d="M31 9 L41 3 L51 9" />
                        <path d="M36 9 L46 3" opacity="0.55" />
                        <rect x="29" y="8" width="24" height="2.5" rx="1" fill="#64748B" stroke="none" />
                      </g>
                    ) : (
                      <rect x="24" y="6.5" width="34" height="4" rx="1.8" fill="#94A3B8" stroke="#64748B" strokeWidth="0.6" />
                    )}

                    {/* Main Metallic Car Body */}
                    <rect
                      x="1.5"
                      y="10"
                      width="79"
                      height="35"
                      rx="5"
                      fill={`url(#${bodyGradId})`}
                      stroke={isMatched ? '#0C831F' : isSelected ? '#1D4ED8' : '#94A3B8'}
                      strokeWidth={isMatched || isSelected ? '2' : '1.15'}
                    />

                    {/* Continuous Smoked Panoramic Window Fascia */}
                    <rect x="11" y="14" width="60" height="12.5" rx="2" fill="#0F172A" />
                    <rect x="13" y="15.8" width="11" height="8.8" rx="1" fill="#38BDF8" opacity="0.28" />
                    <rect x="26.5" y="15.8" width="11" height="8.8" rx="1" fill="#38BDF8" opacity="0.28" />
                    <rect x="44.5" y="15.8" width="11" height="8.8" rx="1" fill="#38BDF8" opacity="0.28" />
                    <rect x="58" y="15.8" width="11" height="8.8" rx="1" fill="#38BDF8" opacity="0.28" />

                    {/* End Sliding Plug Boarding Doors */}
                    <rect x="3.5" y="13.5" width="5.5" height="27" rx="1" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="0.7" />
                    <rect x="4.6" y="15.5" width="3.3" height="8" rx="0.8" fill="#1E293B" />
                    <rect x="73" y="13.5" width="5.5" height="27" rx="1" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="0.7" />
                    <rect x="74.1" y="15.5" width="3.3" height="8" rx="0.8" fill="#1E293B" />

                    {/* Signature Class Livery Stripe */}
                    <rect x="2" y="28" width="78" height="3.8" fill={style.bandColor} />

                    {/* Sharp Centered Coach Number */}
                    <text
                      x="41"
                      y="40.5"
                      textAnchor="middle"
                      fill={isMatched ? '#0C831F' : isSelected ? '#1D4ED8' : '#0F172A'}
                      fontSize="10.5"
                      fontWeight="900"
                      fontFamily="system-ui, -apple-system, sans-serif"
                    >
                      {label}
                    </text>

                    {/* Dark Undercarriage Skirt + Twin Rail Wheel Bogies */}
                    <rect x="2" y="42" width="78" height="3.2" rx="1" fill="#334155" />
                    <circle cx="15" cy="49" r="3.8" fill="#0F172A" stroke="#94A3B8" strokeWidth="1" />
                    <circle cx="15" cy="49" r="1.4" fill="#64748B" />
                    <circle cx="25" cy="49" r="3.8" fill="#0F172A" stroke="#94A3B8" strokeWidth="1" />
                    <circle cx="25" cy="49" r="1.4" fill="#64748B" />
                    <circle cx="57" cy="49" r="3.8" fill="#0F172A" stroke="#94A3B8" strokeWidth="1" />
                    <circle cx="57" cy="49" r="1.4" fill="#64748B" />
                    <circle cx="67" cy="49" r="3.8" fill="#0F172A" stroke="#94A3B8" strokeWidth="1" />
                    <circle cx="67" cy="49" r="1.4" fill="#64748B" />
                  </svg>
                </motion.button>

                {/* Sealed Black Corridor Bellows Between Vande Bharat Coaches */}
                {idx < coaches.length - 1 && (
                  <div className="w-[4.5px] h-[31px] bg-[#1E293B] mb-[11px] shrink-0 border-y border-slate-500" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Explicit Selected Bogie Sequence Readout */}
      <div className="rounded-2xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-3 h-3 rounded-full shrink-0 ring-2 ring-white shadow-2xs"
            style={{ backgroundColor: activeStyle.bandColor }}
          />
          <div className="min-w-0">
            <span className="font-black text-slate-900 block truncate">
              Coach {activeCoachCode} • {activeStyle.label}
            </span>
            <span className="text-[10px] font-semibold text-slate-500 block">
              Tap any coach above or badge pill to inspect position
            </span>
          </div>
        </div>
        <span className="shrink-0 font-black text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-full text-[10.5px]">
          {activeBogieNumber > 0 ? `#${activeBogieNumber} from Engine` : 'Lead Aero Unit'}
        </span>
      </div>
    </div>
  );
};
