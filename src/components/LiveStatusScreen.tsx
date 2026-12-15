import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  RefreshCw,
  TrainFront,
  MapPin,
  ArrowRight,
  Clock,
  CheckCircle2,
  CircleDot,
  Share2,
  ChevronUp,
  ChevronDown,
  Zap,
  ShieldCheck,
  Check,
  Navigation,
  Globe,
} from 'lucide-react';
import type { CoachPositionItem, JourneyContext, LiveTimelinePoint } from '../types';
import { shareContentNative } from '../lib/supabase';
import { TrainCoachDiagram } from './TrainCoachDiagram';

interface LiveStatusScreenProps {
  journey: JourneyContext;
  onBack: () => void;
  onRefresh: () => Promise<void>;
  onOrderNow: () => void;
}

export const LiveStatusScreen: React.FC<LiveStatusScreenProps> = ({
  journey,
  onBack,
  onRefresh,
  onOrderNow,
}) => {
  const [refreshing, setRefreshing] = useState(false);
  const [showEarlier, setShowEarlier] = useState(false);
  const [showLater, setShowLater] = useState(false);
  const [expandedStopIdx, setExpandedStopIdx] = useState<number | null>(null);
  const [showCoachDrawer, setShowCoachDrawer] = useState(false);
  const [shareToast, setShareToast] = useState(false);
  const liveStationRef = useRef<HTMLDivElement | null>(null);

  const handleRefresh = async () => {
    setRefreshing(true);
    await onRefresh();
    setRefreshing(false);
  };

  const timeline = journey.timeline || [];
  const hasTimeline = timeline.length > 0;

  const visibleStops: LiveTimelinePoint[] = useMemo(() => {
    if (hasTimeline) {
      return timeline.filter(
        (pt) => pt.type === 'stoppage' || pt.status === 'current' || pt.stationCode === 'ANVT'
      );
    }
    return (journey.routeStations || []).map((s) => ({
      type: 'stoppage' as const,
      status: 'upcoming' as const,
      stationCode: s.stnCode,
      stationName: s.stnName,
      platform: s.platform ? String(s.platform) : undefined,
      arrival: { scheduled: s.arrival },
      departure: { scheduled: s.departure },
    }));
  }, [hasTimeline, timeline, journey.routeStations]);

  const currentIdx = visibleStops.findIndex(
    (pt) => pt.status === 'current' || pt.stationCode === journey.currentStationCode
  );
  const focalIdx =
    currentIdx !== -1
      ? currentIdx
      : Math.max(
          0,
          visibleStops.findIndex((pt) => pt.status === 'upcoming')
        );

  const currentStop = visibleStops[focalIdx] || null;
  const nextStop = visibleStops[focalIdx + 1] || null;
  const firstStop = visibleStops[0];
  const lastStop = visibleStops[visibleStops.length - 1];

  const originLabel = journey.originCode || firstStop?.stationCode || 'SRC';
  const destLabel = journey.destinationCode || lastStop?.stationCode || 'DSTN';
  const destFullName = journey.destinationName || lastStop?.stationName || destLabel;

  const coachList: CoachPositionItem[] = useMemo(() => {
    const raw = journey.coachPosition;
    if (!Array.isArray(raw) || raw.length === 0) return [];
    return [...raw].sort((a, b) => Number(a.position || 0) - Number(b.position || 0));
  }, [journey.coachPosition]);

  const userCoachClean = (journey.coach || '').replace(/^Coach\s*/i, '').trim().toUpperCase();

  useEffect(() => {
    if (liveStationRef.current) {
      liveStationRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [focalIdx]);

  const handleShareNative = async () => {
    const atStation = currentStop
      ? `${currentStop.stationName} (${currentStop.stationCode})`
      : journey.statusNote || 'En route';
    const nextStopTxt = nextStop
      ? `${nextStop.stationName} (${nextStop.stationCode}) • Dep ${
          nextStop.departure?.actual || nextStop.departure?.scheduled || '--'
        }`
      : `${destFullName}`;

    const message = [
      `🚆 *Live Train Status — #${journey.trainNumber}*`,
      `${journey.trainName} (${originLabel} → ${destLabel})`,
      `📍 *Now at:* ${atStation}${currentStop?.platform ? ` • PF ${currentStop.platform}` : ''}`,
      `➡️ *Next Stop:* ${nextStopTxt}`,
      journey.statusNote ? `🕒 *Update:* ${journey.statusNote}` : null,
      `\nChecked by RailQuick • https://www.railquick.in`,
    ]
      .filter(Boolean)
      .join('\n');

    await shareContentNative({
      title: `Train #${journey.trainNumber} Live Status`,
      text: message,
    });
    setShareToast(true);
    setTimeout(() => setShareToast(false), 2400);
  };

  const sharpEndIdx = Math.min(visibleStops.length - 1, focalIdx + 2);
  const earlierCount = focalIdx;
  const laterCount = Math.max(0, visibleStops.length - 1 - sharpEndIdx);

  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -24 }}
      transition={{ duration: 0.28 }}
      className="min-h-dvh w-full bg-[#F4F6F9] text-slate-900 flex flex-col pb-24"
    >
      {/* Share Toast */}
      <AnimatePresence>
        {shareToast && (
          <motion.div
            initial={{ opacity: 0, y: -18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -18 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#0F172A] text-white px-4 py-1.5 rounded-full shadow-lg flex items-center gap-1.5 text-xs font-extrabold"
          >
            <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
            <span>Status copied &amp; share sheet opened</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Sticky Header */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-100 px-3.5 py-3.5 flex items-center justify-between gap-2 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-slate-800" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="inline-block w-2 h-2 rounded-full bg-[#0C831F] animate-pulse" />
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0C831F]">
                #{journey.trainNumber} • {originLabel} → {destLabel}
              </span>
            </div>
            <h1 className="text-[16px] font-black text-slate-900 truncate leading-tight">
              {journey.trainName}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={handleShareNative}
            className="h-9 px-3 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#0C831F] font-extrabold text-xs flex items-center gap-1.5 cursor-pointer"
            title="Share Live Train Status"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share</span>
          </motion.button>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-emerald-50 text-[#0C831F] flex items-center justify-center cursor-pointer"
            title="Refresh Live Status"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

        {/* Systematic Green Live Status Summary (Starts at current active station + Passed / Ahead counts — zero TBA Platform / timetable noise) */}
        <motion.div
          whileTap={{ scale: 0.99 }}
          onClick={() => liveStationRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          className="mx-3.5 mt-3.5 text-left rounded-[24px] bg-gradient-to-br from-[#062917] via-[#0B5A28] to-[#0C831F] border border-[#075813] border-b-[5px] border-b-[#04340B] text-white p-4 shadow-[0_14px_30px_rgba(12,131,31,0.24)] cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 bg-white/15 border border-white/15 text-[10.5px] font-black uppercase tracking-wider text-emerald-100 px-2.5 py-1 rounded-full">
              <MapPin className="w-3 h-3 text-[#4ADE80]" />
              {originLabel} → {destLabel}
            </span>
            <span className="text-[11px] font-bold text-emerald-100/90">
              {journey.formattedDate}
            </span>
          </div>

          <div className="mt-3">
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-200">
              {currentStop?.status === 'current' ? 'Train is currently at' : 'Next active halt'}
            </p>
            <h2 className="mt-0.5 text-[19px] font-black leading-snug break-words">
              {currentStop
                ? `${currentStop.stationName} (${currentStop.stationCode})`
                : journey.trainName}
            </h2>
            {journey.statusNote && !/scheduled timetable loaded/i.test(journey.statusNote) && (
              <p className="mt-1 text-[11.5px] font-semibold text-emerald-100/95 leading-snug">
                {journey.statusNote}
              </p>
            )}
          </div>

          {/* Systematic Route Summary: Crossed | Current Dep | Upcoming Ahead */}
          <div className="mt-3.5 grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-black/22 border border-white/12 px-2.5 py-2">
              <p className="text-[9px] font-black uppercase tracking-wider text-emerald-200/80">
                Crossed
              </p>
              <p className="text-[12.5px] font-black text-white mt-0.5 truncate">
                {earlierCount} {earlierCount === 1 ? 'stop' : 'stops'}
              </p>
            </div>
            <div className="rounded-xl bg-black/22 border border-white/12 px-2.5 py-2">
              <p className="text-[9px] font-black uppercase tracking-wider text-emerald-200/80">
                Departs
              </p>
              <p className="text-[12.5px] font-black text-white mt-0.5 truncate">
                {currentStop?.departure?.actual || currentStop?.departure?.scheduled || '--'}
              </p>
            </div>
            <div className="rounded-xl bg-black/22 border border-white/12 px-2.5 py-2">
              <p className="text-[9px] font-black uppercase tracking-wider text-emerald-200/80">
                Upcoming
              </p>
              <p className="text-[12.5px] font-black text-[#C7F938] mt-0.5 truncate">
                {Math.max(0, visibleStops.length - 1 - focalIdx)} ahead
              </p>
            </div>
          </div>

          {typeof journey.progressPercent === 'number' && (
            <div className="mt-3">
              <div className="h-1.5 w-full rounded-full bg-black/25 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, Math.max(5, journey.progressPercent))}%` }}
                  transition={{ duration: 0.75, ease: 'easeOut' }}
                  className="h-full rounded-full bg-[#C7F938]"
                />
              </div>
              <div className="mt-1.5 flex justify-between text-[10.5px] font-bold text-emerald-100/85">
                <span>{Math.round(journey.progressPercent)}% route covered</span>
                {journey.lastUpdate && <span>{journey.lastUpdate}</span>}
              </div>
            </div>
          )}
        </motion.div>

      {/* Sleek On-Demand Coach & Bogie Position Button + Collapsible RailOne Rake Diagram */}
      {coachList.length > 0 && (
        <div className="mx-3.5 mt-3.5">
          <motion.button
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => setShowCoachDrawer((v) => !v)}
            className="w-full rounded-[20px] bg-white border border-slate-200/80 border-b-[3px] border-b-slate-300 px-4 py-3 flex items-center justify-between shadow-2xs cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 text-[#0C831F] flex items-center justify-center shrink-0">
                <Navigation className="w-4 h-4" />
              </div>
              <div className="text-left">
                <p className="text-[12.5px] font-black text-slate-900 leading-tight">
                  View Coach Position
                </p>
                <p className="text-[10.5px] font-semibold text-slate-500">
                  {coachList.length} Bogies • Train bogie diagram
                </p>
              </div>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-600 transition-transform duration-200 ${
                showCoachDrawer ? 'rotate-180' : ''
              }`}
            />
          </motion.button>

          <AnimatePresence initial={false}>
            {showCoachDrawer && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="overflow-hidden"
              >
                <div className="mt-2 bg-white rounded-[22px] border border-slate-200/80 shadow-xs p-3.5">
                  <TrainCoachDiagram
                    coaches={coachList}
                    highlightCoach={userCoachClean !== 'COACH' ? userCoachClean : undefined}
                    trainNumber={journey.trainNumber}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Route Timeline Card: Starts cleanly from top with Show Past Toggle + 1-2 Blurred Passed Stops -> Active Green Current Stop -> 1-2 Blurred + View Upcoming Toggle */}
      <div className="mx-3.5 mt-3.5 bg-white rounded-[24px] border border-slate-200/80 shadow-xs p-4 space-y-0">
        {earlierCount > 2 && (
          <div className="pb-3 mb-3 border-b border-slate-100 flex justify-center">
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => setShowEarlier((v) => !v)}
              className="w-full py-2 px-3 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 border-b-[3px] border-b-slate-300 text-xs font-black text-slate-700 hover:text-[#0C831F] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <ChevronUp className={`w-3.5 h-3.5 transition-transform ${showEarlier ? '' : 'rotate-180'}`} />
              <span>
                {showEarlier
                  ? 'Hide earlier passed stops'
                  : `Show ${earlierCount - 2} earlier passed stop${earlierCount - 2 > 1 ? 's' : ''}`}
              </span>
            </motion.button>
          </div>
        )}

        {visibleStops.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-8">
            No timeline details available right now.
          </p>
        ) : (
          <>
            {visibleStops.map((pt, index) => {
              const isCurrent = index === focalIdx;
              const isPassed = index < focalIdx;
              const isRecentPassedPreview = isPassed && index >= Math.max(0, focalIdx - 2);
              const isNearUpcoming = index > focalIdx && index <= sharpEndIdx;
              const isPreviewAfterSharp = index > sharpEndIdx && index <= sharpEndIdx + 1;
              const isLater = index > sharpEndIdx + 1;

              if (isPassed && !isRecentPassedPreview && !showEarlier) return null;
              if (isLater && !showLater && index < visibleStops.length - 1) return null;

              const isAnvt = pt.stationCode === 'ANVT';
              const isExpanded = expandedStopIdx === index;
              const arrTime = pt.arrival?.actual || pt.arrival?.scheduled || '--';
              const depTime = pt.departure?.actual || pt.departure?.scheduled || '--';
              const hiddenLaterCount = Math.max(0, visibleStops.length - 1 - (sharpEndIdx + 1));
              const isBeforeCollapsedRemaining =
                (isPreviewAfterSharp ? index === sharpEndIdx + 1 : index === sharpEndIdx) &&
                hiddenLaterCount > 1 &&
                !showLater &&
                index < visibleStops.length - 1;

              // Blur only earlier/upcoming preview stops so active + immediate stops stay crystal sharp
              const isMutedStop = !isCurrent && !isNearUpcoming;

              return (
                <React.Fragment key={`${pt.stationCode}-${index}`}>
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18 }}
                    ref={isCurrent ? liveStationRef : undefined}
                    onClick={() => setExpandedStopIdx(isExpanded ? null : index)}
                    className={`flex gap-3.5 relative cursor-pointer transition-all ${
                      isMutedStop && !isExpanded ? 'opacity-65 blur-[0.45px] hover:opacity-100 hover:blur-0' : ''
                    }`}
                  >
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center z-10 shrink-0 ${
                          isCurrent
                            ? 'bg-[#0C831F] text-white ring-4 ring-emerald-200 shadow-md'
                            : isPassed
                            ? 'bg-emerald-100/90 text-emerald-700'
                            : isNearUpcoming
                            ? 'bg-emerald-50 text-[#0C831F] border border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border border-slate-200'
                        }`}
                      >
                        {isCurrent ? (
                          <TrainFront className="w-4 h-4" />
                        ) : isPassed ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <CircleDot className="w-3 h-3" />
                        )}
                      </div>
                      {index < visibleStops.length - 1 && (
                        <div
                          className={`w-0.5 flex-1 min-h-[34px] ${
                            isPassed ? 'bg-emerald-300/75' : 'bg-slate-200'
                          }`}
                        />
                      )}
                    </div>

                    <div
                      className={`flex-1 pb-4 min-w-0 ${
                        isCurrent
                          ? 'bg-emerald-50/90 border border-emerald-200 rounded-2xl p-3 mb-3 shadow-xs'
                          : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center flex-wrap gap-1.5">
                            <span
                              className={`font-black leading-snug break-words ${
                                isCurrent ? 'text-[15px] text-[#0B1E16]' : 'text-[13.5px] text-slate-800'
                              }`}
                            >
                              {pt.stationName}
                            </span>
                            <span className="text-[10.5px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded shrink-0">
                              {pt.stationCode}
                            </span>
                            {isAnvt && (
                              <span className="text-[10px] font-extrabold bg-[#0C831F] text-white px-2 py-0.5 rounded-full shrink-0">
                                ANVT Hub
                              </span>
                            )}
                          </div>
                          {isCurrent && (
                            <span className="inline-flex items-center gap-1 mt-1 text-[11.5px] font-extrabold text-[#0C831F]">
                              <span className="w-2 h-2 rounded-full bg-[#0C831F] animate-ping" />
                              Train is here now
                            </span>
                          )}
                        </div>

                        {pt.platform && (
                          <span className="text-[11px] font-black text-[#0C831F] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg shrink-0">
                            PF {pt.platform}
                          </span>
                        )}
                      </div>

                      {/* Designer Station Schedule Pills (No clunky "Next:" text!) */}
                      <div className="mt-1.5 flex items-center flex-wrap gap-2 text-[11.5px]">
                        {arrTime !== '--' && arrTime !== 'SRC' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/90 border border-slate-200/80 text-slate-600 font-semibold">
                            Arr <strong className="text-slate-900">{arrTime}</strong>
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/90 border border-slate-200/80 text-slate-600 font-semibold">
                          Dep <strong className="text-slate-900">{depTime}</strong>
                        </span>
                        {pt.distanceKm && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-bold text-[10.5px]">
                            {pt.distanceKm} km
                          </span>
                        )}
                      </div>

                      {/* Full Details Box When Tapping Station Row */}
                      {isExpanded && (
                        <div className="mt-2 rounded-xl bg-white/95 border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-600 space-y-1 shadow-2xs">
                          <p className="font-black text-slate-900">
                            {pt.stationName} ({pt.stationCode})
                            {pt.stationNameHindi ? ` • ${pt.stationNameHindi}` : ''}
                          </p>
                          <p>
                            Scheduled Dep: {pt.departure?.scheduled || '--'} • Platform:{' '}
                            {pt.platform ? `PF ${pt.platform}` : 'TBA'}
                            {pt.distanceKm ? ` • ${pt.distanceKm} km` : ''}
                          </p>
                        </div>
                      )}
                    </div>
                  </motion.div>

                  {isBeforeCollapsedRemaining && (
                    <div className="my-2 pb-2 flex items-center gap-3">
                      <div className="flex flex-col items-center w-7 shrink-0">
                        <div className="w-0.5 h-8 border-l-2 border-dashed border-emerald-400" />
                      </div>
                      <motion.button
                        whileTap={{ scale: 0.97, y: 1 }}
                        type="button"
                        onClick={() => setShowLater(true)}
                        className="flex-1 py-2.5 px-4 rounded-2xl bg-[#ECFDF5] hover:bg-[#DCFCE7] border border-emerald-300 border-b-[3px] border-b-[#0C831F] text-xs font-black text-[#0C831F] flex items-center justify-between cursor-pointer shadow-2xs transition-colors"
                      >
                        <span>
                          View upcoming stations
                        </span>
                        <ChevronDown className="w-4 h-4 stroke-[2.5]" />
                      </motion.button>
                    </div>
                  )}
                </React.Fragment>
              );
            })}

            {showLater && laterCount > 1 && (
              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowLater(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-600 hover:border-[#0C831F] hover:text-[#0C831F] cursor-pointer"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Hide upcoming stations</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Subtle Route Completion Pill Footer (Replaced Verified Live NTES card) */}
      <div className="mx-3.5 mt-4 rounded-2xl bg-white/80 border border-slate-200/70 px-4 py-2.5 flex items-center justify-between text-[11px] font-bold text-slate-500">
        <span>Destination: {destFullName}</span>
        {typeof journey.progressPercent === 'number' && (
          <span className="text-[#0C831F] font-black">{journey.progressPercent}% covered</span>
        )}
      </div>

      {/* Bottom Sticky Bistro-style Tactile CTA */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] bg-white/95 backdrop-blur border-t border-slate-200 px-4 py-3 z-40 shadow-[0_-8px_24px_rgba(15,23,42,0.06)]">
        <motion.button
          whileTap={{ scale: 0.98, y: 2 }}
          transition={{ type: 'spring', stiffness: 450, damping: 24 }}
          onClick={onOrderNow}
          className="w-full h-[54px] rounded-[18px] bg-[#0C831F] hover:bg-[#0A6E1A] text-white font-black text-[15.5px] tracking-[-0.01em] border border-[#075813] border-b-[4px] border-b-[#05450E] shadow-[0_8px_20px_rgba(12,131,31,0.24)] flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <Zap className="w-4 h-4 fill-[#F8CB46] text-[#F8CB46]" />
          <span>
            {journey.serviceability?.isArrivingAtAnvt ? 'Order Now at ANVT' : 'Order Now'}
          </span>
          <ArrowRight className="w-5 h-5 stroke-[2.5]" />
        </motion.button>
      </div>
    </motion.div>
  );
};
