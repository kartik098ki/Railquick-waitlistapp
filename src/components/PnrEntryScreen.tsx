import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Ticket,
  TrainFront,
  ArrowRight,
  Search,
  Headphones,
  Instagram,
  Loader2,
  User as UserIcon,
  X,
  ChevronRight,
  Heart,
  Star,
  ShieldCheck,
  ShieldAlert,
  PhoneCall,
  ExternalLink,
  Users,
  Calendar,
  Navigation,
} from 'lucide-react';
import type { CoachPositionItem, JourneyContext, PublicConfig, UserProfile } from '../types';
import { useBackHandler } from '../lib/backHandler';
import { openExternalDirect, openInstagramDirect } from '../lib/supabase';
import { TrainCoachDiagram } from './TrainCoachDiagram';

interface PnrEntryScreenProps {
  user: UserProfile;
  publicConfig: PublicConfig;
  onPnrResolved: (journey: JourneyContext) => void;
  onLiveResolved: (journey: JourneyContext) => void;
  onOpenContact: () => void;
  onOpenAccount: () => void;
}

interface TrainSuggestion {
  trainNo: string;
  trainName: string;
  trainType?: string;
  daysOfRun?: string;
}

type DateMode = 'auto' | 0 | -1 | 'custom';

function toISODateLocal(date: Date): string {
  const ist = new Date(date.getTime() + 5.5 * 3600 * 1000);
  const yyyy = ist.getUTCFullYear();
  const mm = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(ist.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function isoToDDMMYYYY(iso: string): string {
  const [yyyy, mm, dd] = iso.split('-');
  if (!yyyy || !mm || !dd) return '';
  return `${dd}-${mm}-${yyyy}`;
}

function isoToShortLabel(iso: string): string {
  const [, mm, dd] = iso.split('-');
  if (!mm || !dd) return 'Date';
  return `${dd}/${mm}`;
}

function formatDateOption(offsetDays: number): { label: string; value: string } {
  const istNow = new Date(Date.now() + 5.5 * 3600 * 1000);
  istNow.setUTCDate(istNow.getUTCDate() + offsetDays);
  const dd = String(istNow.getUTCDate()).padStart(2, '0');
  const mm = String(istNow.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = istNow.getUTCFullYear();
  const value = `${dd}-${mm}-${yyyy}`;
  if (offsetDays === 0) return { label: 'Today', value };
  if (offsetDays === -1) return { label: 'Yesterday', value };
  return { label: `${dd}/${mm}`, value };
}

const REVIEWS_LIST = [
  {
    name: 'Ananya Sharma',
    route: 'ANVT Halt • Coach B2',
    quote:
      'Needed baby wipes and Bisleri urgently mid-journey — delivered right to our berth at exact printed MRP.',
    tag: 'Family Travel',
  },
  {
    name: 'Rohit Verma',
    route: '12419 Gomti Exp • C4',
    quote:
      'Hot masala chai and samosa reached my seat without stepping down at the crowded platform. Super quick!',
    tag: 'Cafe & Snacks',
  },
  {
    name: 'Priya Nair',
    route: 'ANVT Halt • Coach A1',
    quote:
      'Ordered Electral ORS, Dolo 650, and a Type-C cable during a 5-min halt. GPS tracking synced accurately.',
    tag: 'OTC & Tech',
  },
  {
    name: 'Arjun Malhotra',
    route: '12558 Sapt Kranti • B4',
    quote:
      'Clean insulated parcel handed right at my lower berth in seconds. No running to station stalls anymore.',
    tag: 'Express Halt',
  },
];

function ReviewsCarousel() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pausedUntilRef = useRef<number>(0);
  const subpixelAccRef = useRef<number>(0);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    let rafId = 0;

    const tick = () => {
      if (Date.now() > pausedUntilRef.current && el.scrollWidth > el.clientWidth) {
        subpixelAccRef.current += 0.72;
        const pxStep = Math.floor(subpixelAccRef.current);
        if (pxStep >= 1) {
          el.scrollLeft += pxStep;
          subpixelAccRef.current -= pxStep;
          const half = el.scrollWidth / 2;
          if (el.scrollLeft >= half) {
            el.scrollLeft -= half;
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const pauseBriefly = (ms = 2200) => {
    pausedUntilRef.current = Date.now() + ms;
  };

  return (
    <div
      ref={trackRef}
      onPointerDown={() => pauseBriefly(4500)}
      onPointerUp={() => pauseBriefly(2000)}
      onTouchStart={() => pauseBriefly(4500)}
      onTouchEnd={() => pauseBriefly(2000)}
      onWheel={() => pauseBriefly(2500)}
      className="w-full overflow-x-auto no-scrollbar pb-1 cursor-grab active:cursor-grabbing"
    >
      <div className="flex w-max px-2">
        {[...REVIEWS_LIST, ...REVIEWS_LIST].map((rev, idx) => (
          <div
            key={`${rev.name}-${idx}`}
            className="shrink-0 w-[238px] mx-1.5 bg-white rounded-[20px] border border-slate-200/80 border-b-[3px] border-b-slate-300/80 p-3.5 shadow-[0_6px_16px_rgba(15,23,42,0.04)] flex flex-col justify-between select-none"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                  ))}
                </div>
                <span className="text-[9.5px] font-extrabold text-[#0C831F] bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-full">
                  {rev.tag}
                </span>
              </div>

              <p className="mt-2.5 text-[11.5px] font-medium text-slate-600 leading-relaxed line-clamp-3">
                &ldquo;{rev.quote}&rdquo;
              </p>
            </div>

            <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11.5px] font-black text-slate-900 truncate">{rev.name}</p>
                <p className="text-[10px] font-semibold text-slate-400 truncate">{rev.route}</p>
              </div>
              <ShieldCheck className="w-4 h-4 text-[#0C831F] shrink-0" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export const PnrEntryScreen: React.FC<PnrEntryScreenProps> = ({
  user,
  publicConfig,
  onPnrResolved,
  onLiveResolved,
  onOpenContact,
  onOpenAccount,
}) => {
  const [activeTab, setActiveTab] = useState<'pnr' | 'live'>('pnr');
  const [pnrInput, setPnrInput] = useState('');

  // NTES-style train search + live lookup state
  const [trainQuery, setTrainQuery] = useState('');
  const [selectedTrain, setSelectedTrain] = useState<TrainSuggestion | null>(null);
  const [ntesSuggestions, setNtesSuggestions] = useState<TrainSuggestion[]>([]);
  const [ntesSearching, setNtesSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [dateMode, setDateMode] = useState<DateMode>('auto');
  const [customDateIso, setCustomDateIso] = useState(() => toISODateLocal(new Date()));

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [quickSheet, setQuickSheet] = useState<'find_train' | 'rail_madad' | 'coach_position' | null>(null);
  const [findQuery, setFindQuery] = useState('');
  const [findResults, setFindResults] = useState<TrainSuggestion[]>([]);
  const [findLoading, setFindLoading] = useState(false);

  // Standalone Coach / Bogie Position Explorer State
  const [coachTrainNo, setCoachTrainNo] = useState('');
  const [coachHighlight, setCoachHighlight] = useState('');
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [coachResult, setCoachResult] = useState<{
    trainNumber: string;
    trainName: string;
    date: string;
    coaches: CoachPositionItem[];
    fullJourney: JourneyContext;
  } | null>(null);

  const searchAbortRef = useRef<AbortController | null>(null);

  useBackHandler(
    Boolean(quickSheet || showDropdown),
    () => {
      if (quickSheet) {
        setQuickSheet(null);
        return true;
      }
      if (showDropdown) {
        setShowDropdown(false);
        return true;
      }
      return false;
    },
    30
  );

  const todayOpt = formatDateOption(0);
  const yesterdayOpt = formatDateOption(-1);
  const todayIso = toISODateLocal(new Date());
  const minDateIso = toISODateLocal(new Date(Date.now() - 5 * 86400 * 1000));

  // Token-saving Live Train Lookup: do NOT call /api/train/search on partial 2-4 char typing!
  // Only search automatically when user enters a complete 5-digit train number, OR explicitly taps Find.
  const triggerTrainSearch = async (queryText: string) => {
    const raw = queryText.trim();
    if (raw.length < 2) {
      setNtesSuggestions([]);
      setShowDropdown(false);
      return;
    }
    if (searchAbortRef.current) searchAbortRef.current.abort();
    const ctrl = new AbortController();
    searchAbortRef.current = ctrl;
    setNtesSearching(true);
    try {
      const res = await fetch(`/api/train/search?q=${encodeURIComponent(raw)}`, {
        signal: ctrl.signal,
      });
      const json = await res.json();
      const list: TrainSuggestion[] = json.trains || [];
      setNtesSuggestions(list.slice(0, 6));
      setShowDropdown(true);
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setNtesSuggestions([]);
      }
    } finally {
      setNtesSearching(false);
    }
  };

  useEffect(() => {
    if (activeTab !== 'live') return;
    const raw = trainQuery.trim();
    if (selectedTrain && raw === `${selectedTrain.trainNo} • ${selectedTrain.trainName}`) {
      setShowDropdown(false);
      return;
    }
    // Only auto-query if user typed an exact 5-digit train number (saves API tokens!)
    if (!/^\d{5}$/.test(raw)) {
      if (raw.length === 0) {
        setNtesSuggestions([]);
        setShowDropdown(false);
      }
      return;
    }
    const timer = setTimeout(() => {
      triggerTrainSearch(raw);
    }, 180);
    return () => clearTimeout(timer);
  }, [trainQuery, activeTab, selectedTrain]);

  const handleCheckPnr = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = pnrInput.replace(/\D/g, '');
    if (cleaned.length !== 10) {
      setErrorMsg('Please enter a valid 10-digit PNR number.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/pnr/${cleaned}`, {
        headers: { 'x-user-id': user.id },
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMsg(json.error || 'Could not verify this PNR number.');
        setLoading(false);
        return;
      }
      const d = json.data;
      const firstStop = d.routeStations?.[0];
      const lastStop = d.routeStations?.[d.routeStations.length - 1];
      const journey: JourneyContext = {
        sourceType: 'pnr',
        pnr: d.pnr,
        trainNumber: d.trainNumber,
        trainName: d.trainName,
        coach: d.coach,
        seatNumber: d.seatNumber,
        travelClass: d.travelClass,
        dateOfJourney: d.dateOfJourney,
        formattedDate: d.formattedDate,
        boardingCode: d.boardingPoint?.code || d.source?.code,
        boardingName: d.boardingPoint?.name || d.source?.name,
        originCode: d.source?.code || firstStop?.stnCode,
        originName: d.source?.name || firstStop?.stnName,
        destinationCode: d.destination?.code || lastStop?.stnCode,
        destinationName: d.destination?.name || lastStop?.stnName,
        chartStatus: d.chartStatus,
        statusNote: d.liveStatus?.statusNote,
        lastUpdate: d.liveStatus?.lastUpdate,
        currentStationCode: d.liveStatus?.currentStationCode,
        progressPercent: d.liveStatus?.progress?.percent,
        timeline: d.liveStatus?.timeline || [],
        routeStations: d.routeStations || [],
        coachPosition: Array.isArray(d.liveStatus?.coachPosition) ? d.liveStatus.coachPosition : null,
        serviceability: d.serviceability,
      };
      onPnrResolved(journey);
    } catch {
      setErrorMsg('Network error while checking PNR. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckLive = async (overrideTrainNo?: string, forceAuto?: boolean) => {
    const rawCandidate =
      overrideTrainNo ??
      selectedTrain?.trainNo ??
      (trainQuery.match(/\b\d{5}\b/)?.[0] || (/^\d+$/.test(trainQuery.trim()) ? trainQuery.trim() : ''));

    if (rawCandidate.length !== 5) {
      const q = trainQuery.trim();
      if (!overrideTrainNo && q.length >= 2) {
        setLoading(true);
        setErrorMsg(null);
        try {
          const searchRes = await fetch(`/api/train/search?q=${encodeURIComponent(q)}`);
          const searchJson = await searchRes.json();
          const list: TrainSuggestion[] = searchJson.trains || [];
          if (list.length === 1) {
            const only = list[0];
            setSelectedTrain(only);
            setTrainQuery(`${only.trainNo} • ${only.trainName}`);
            setLoading(false);
            return handleCheckLive(only.trainNo, forceAuto);
          } else if (list.length > 1) {
            setNtesSuggestions(list.slice(0, 6));
            setShowDropdown(true);
            setLoading(false);
            return;
          }
        } catch {}
        setLoading(false);
      }
      setErrorMsg('Enter a full 5-digit train number or type full train name & tap Search.');
      return;
    }

    setShowDropdown(false);
    setLoading(true);
    setErrorMsg(null);
    try {
      const effectiveMode = forceAuto ? 'auto' : dateMode;
      const targetDate =
        effectiveMode === 'auto' || effectiveMode === 0
          ? todayOpt.value
          : effectiveMode === -1
            ? yesterdayOpt.value
            : isoToDDMMYYYY(customDateIso) || todayOpt.value;
      const queryParams =
        effectiveMode === 'auto' ? `date=${targetDate}` : `date=${targetDate}&exact=1`;

      const res = await fetch(`/api/train/${rawCandidate}/live?${queryParams}`, {
        headers: { 'x-user-id': user.id },
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMsg(json.error || 'Train not currently running or live status unavailable.');
        setLoading(false);
        return;
      }
      const d = json.data;
      const firstStop = d.routeStations?.[0];
      const lastStop = d.routeStations?.[d.routeStations.length - 1];
      const journey: JourneyContext = {
        sourceType: 'live_status',
        trainNumber: d.trainNumber,
        trainName: d.trainName,
        coach: 'Coach',
        seatNumber: 'Select Seat',
        formattedDate: d.date,
        originCode: d.trainInfo?.from_stn_code || firstStop?.stnCode,
        originName: d.trainInfo?.from_stn_name || firstStop?.stnName,
        destinationCode: d.trainInfo?.to_stn_code || lastStop?.stnCode,
        destinationName: d.trainInfo?.to_stn_name || lastStop?.stnName,
        statusNote: d.statusNote,
        lastUpdate: d.lastUpdate,
        currentStationCode: d.currentStationCode,
        progressPercent: d.progress?.percent,
        timeline: d.timeline || [],
        routeStations: d.routeStations || [],
        coachPosition: Array.isArray(d.coachPosition) ? d.coachPosition : null,
        serviceability: d.serviceability,
      };
      onLiveResolved(journey);
    } catch {
      setErrorMsg('Network error while fetching live status.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectNtesTrain = (train: TrainSuggestion) => {
    setSelectedTrain(train);
    setTrainQuery(`${train.trainNo} • ${train.trainName}`);
    setShowDropdown(false);
    setDateMode('auto');
    handleCheckLive(train.trainNo, true);
  };

  const handleSearchTrain = async (q: string) => {
    setFindQuery(q);
    if (q.trim().length < 2) {
      setFindResults([]);
      return;
    }
    setFindLoading(true);
    try {
      const res = await fetch(`/api/train/search?q=${encodeURIComponent(q.trim())}`);
      const json = await res.json();
      setFindResults(json.trains || []);
    } catch {
      setFindResults([]);
    } finally {
      setFindLoading(false);
    }
  };

  const handleCheckCoachPosition = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const num = coachTrainNo.replace(/\D/g, '').slice(0, 5);
    if (num.length !== 5) {
      setCoachError('Please enter a 5-digit train number.');
      return;
    }
    setCoachLoading(true);
    setCoachError(null);
    setCoachResult(null);
    try {
      const res = await fetch(`/api/train/${num}/live?date=${todayOpt.value}`, {
        headers: { 'x-user-id': user.id },
      });
      const json = await res.json();
      if (!res.ok || !json.success || !json.data) {
        setCoachError(json.error || 'Could not load train details right now.');
        setCoachLoading(false);
        return;
      }
      const d = json.data;
      const rawCoaches: CoachPositionItem[] = Array.isArray(d.coachPosition)
        ? [...d.coachPosition].sort((a, b) => Number(a.position || 0) - Number(b.position || 0))
        : [];
      const firstStop = d.routeStations?.[0];
      const lastStop = d.routeStations?.[d.routeStations.length - 1];
      const fullJourney: JourneyContext = {
        sourceType: 'live_status',
        trainNumber: d.trainNumber,
        trainName: d.trainName,
        coach: coachHighlight.trim().toUpperCase() || 'Coach',
        seatNumber: 'Select Seat',
        formattedDate: d.date,
        originCode: d.trainInfo?.from_stn_code || firstStop?.stnCode,
        originName: d.trainInfo?.from_stn_name || firstStop?.stnName,
        destinationCode: d.trainInfo?.to_stn_code || lastStop?.stnCode,
        destinationName: d.trainInfo?.to_stn_name || lastStop?.stnName,
        statusNote: d.statusNote,
        lastUpdate: d.lastUpdate,
        currentStationCode: d.currentStationCode,
        progressPercent: d.progress?.percent,
        timeline: d.timeline || [],
        routeStations: d.routeStations || [],
        coachPosition: rawCoaches,
        serviceability: d.serviceability,
      };
      setCoachResult({
        trainNumber: d.trainNumber,
        trainName: d.trainName,
        date: d.date,
        coaches: rawCoaches,
        fullJourney,
      });
    } catch {
      setCoachError('Network error while checking coach sequence.');
    } finally {
      setCoachLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -24 }}
      transition={{ duration: 0.3 }}
      className="min-h-dvh w-full bg-[#F7F9FB] text-slate-900 flex flex-col justify-between pb-6"
    >
      <div>
        {/* Clean Full-Width Compact Hero Banner (Train Clearly Visible on Right) */}
        <div className="relative w-full h-[182px] bg-white overflow-hidden">
          <img
            src="/assets/pnr-hero.jpg"
            alt="Train arriving at platform"
            className="absolute inset-0 w-full h-full object-cover object-[85%_center]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/70 to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#F7F9FB] to-transparent pointer-events-none" />

          {/* Top-right Account Avatar cleanly below Android status bar */}
          <div className="relative z-10 flex items-center justify-end px-3.5 pt-3.5">
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={onOpenAccount}
              className="w-10 h-10 rounded-full bg-white shadow-[0_4px_14px_rgba(15,23,42,0.12)] border border-slate-200 overflow-hidden flex items-center justify-center cursor-pointer"
              title="Your Account"
            >
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.fullName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <UserIcon className="w-4 h-4 text-slate-700" />
              )}
            </motion.button>
          </div>

          <div className="relative z-10 px-4 pt-3 max-w-[68%]">
            <h1 className="text-[24px] font-black italic uppercase tracking-[-0.03em] leading-[1.03] flex flex-col">
              <span className="text-[#0F172A]">Delivered to</span>
              <span className="inline-flex items-baseline gap-1 text-[#0C831F] drop-shadow-[0_1px_0_rgba(6,78,17,0.18)]">
                <span>your seat</span>
                <span className="inline-block w-2 h-2 bg-[#0C831F]" />
              </span>
            </h1>
            <p className="mt-1.5 text-[10.5px] text-slate-800 font-bold leading-snug">
              Get 1,000+ products at your seat
            </p>
          </div>
        </div>

        {/* India's First Train Delivery App + Compact Checked Here Strip Above Card */}
        <div className="mx-3 mt-1.5 mb-2 flex flex-col items-center justify-center relative z-20 gap-1">
          <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">
            India&apos;s First Train Delivery App
          </p>
          <div className="inline-flex items-center gap-1.5 bg-emerald-50/95 border border-emerald-200/80 text-[#0C831F] px-2.5 py-0.5 rounded-full text-[9.5px] font-black tracking-wide shadow-2xs">
            <Users className="w-2.5 h-2.5 shrink-0" />
            <span>1,20,000+ people checked here</span>
          </div>
        </div>

        {/* Main PNR / Live Status Card comfortably proportioned across screen width */}
        <div className="mx-3 relative z-20 bg-white rounded-[24px] p-4 shadow-[0_14px_38px_rgba(15,23,42,0.07)] border border-slate-200/80">
          {/* Bistro-style Segmented Switcher */}
          <div className="grid grid-cols-2 bg-[#EEF2F6] p-1 rounded-[18px] relative border border-slate-200/60">
            <button
              type="button"
              onClick={() => {
                setActiveTab('pnr');
                setErrorMsg(null);
                setShowDropdown(false);
              }}
              className={`relative z-10 flex items-center justify-center gap-2 py-2.5 rounded-[14px] text-[13.5px] font-extrabold transition-colors cursor-pointer ${
                activeTab === 'pnr' ? 'text-white' : 'text-slate-600'
              }`}
            >
              {activeTab === 'pnr' && (
                <motion.div
                  layoutId="pnr-live-pill"
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                  className="absolute inset-0 bg-[#0C831F] rounded-[14px] border border-[#075813] border-b-[3px] border-b-[#05450E] -z-10"
                />
              )}
              <Ticket className="w-4 h-4" />
              <span>PNR Status</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('live');
                setErrorMsg(null);
              }}
              className={`relative z-10 flex items-center justify-center gap-2 py-2.5 rounded-[14px] text-[13.5px] font-extrabold transition-colors cursor-pointer ${
                activeTab === 'live' ? 'text-white' : 'text-slate-600'
              }`}
            >
              {activeTab === 'live' && (
                <motion.div
                  layoutId="pnr-live-pill"
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                  className="absolute inset-0 bg-[#0C831F] rounded-[14px] border border-[#075813] border-b-[3px] border-b-[#05450E] -z-10"
                />
              )}
              <TrainFront className="w-4 h-4" />
              <span>Live Status</span>
            </button>
          </div>

          <AnimatePresence mode="wait">
            {activeTab === 'pnr' ? (
              <motion.form
                key="tab-pnr"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.18 }}
                onSubmit={handleCheckPnr}
                className="mt-4"
              >
                <div className="flex items-center justify-between mb-2 px-1">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                    10-Digit IRCTC PNR
                  </label>
                  <span className="text-[10.5px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                    {pnrInput.length}/10 digits
                  </span>
                </div>

                <div className="flex items-center gap-2.5 bg-[#F8FAFC] border border-slate-200 focus-within:border-[#0C831F] focus-within:bg-white rounded-[18px] px-3.5 h-[54px] transition-all shadow-inner shadow-slate-100/80">
                  <Ticket className="w-5 h-5 text-[#0C831F] shrink-0" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={pnrInput}
                    onChange={(e) => {
                      setErrorMsg(null);
                      setPnrInput(e.target.value.replace(/\D/g, '').slice(0, 10));
                    }}
                    placeholder="Enter 10-digit PNR number"
                    className="w-full bg-transparent text-[16.5px] font-bold tracking-wider text-slate-900 placeholder:text-slate-400 placeholder:font-medium placeholder:tracking-normal focus:outline-none"
                  />
                  {pnrInput && (
                    <button
                      type="button"
                      onClick={() => setPnrInput('')}
                      className="p-1.5 rounded-full bg-slate-200/70 text-slate-500 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {errorMsg && (
                  <p className="mt-2.5 text-xs font-semibold text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
                    {errorMsg}
                  </p>
                )}

                {/* Bistro 3D Tactile Primary CTA Button */}
                <motion.button
                  whileTap={{ scale: 0.985, y: 2 }}
                  type="submit"
                  disabled={loading}
                  className="mt-4 w-full h-[54px] rounded-[18px] bg-[#0C831F] hover:bg-[#0A6E1A] text-white font-black text-[15.5px] tracking-[-0.01em] border border-[#075813] border-b-[4px] border-b-[#05450E] shadow-[0_8px_20px_rgba(12,131,31,0.22)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Verifying PNR &amp; Route...</span>
                    </>
                  ) : (
                    <>
                      <span>Continue to Order</span>
                      <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                    </>
                  )}
                </motion.button>
              </motion.form>
            ) : (
              <motion.div
                key="tab-live"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.18 }}
                className="mt-4 relative"
              >
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2 px-1">
                  Train No. or Name
                </label>

                {/* Live Search Input with silent autocomplete */}
                <div className="relative">
                  <div className="flex items-center gap-2.5 bg-[#F8FAFC] border border-slate-200 focus-within:border-[#0C831F] focus-within:bg-white rounded-[18px] px-3.5 h-[54px] transition-all shadow-inner shadow-slate-100/80">
                    <TrainFront className="w-5 h-5 text-[#0C831F] shrink-0" />
                    <input
                      type="text"
                      value={trainQuery}
                      onFocus={() => {
                        if (ntesSuggestions.length > 0 && !selectedTrain) setShowDropdown(true);
                      }}
                      onChange={(e) => {
                        setErrorMsg(null);
                        setSelectedTrain(null);
                        setTrainQuery(e.target.value);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleCheckLive();
                        }
                      }}
                      placeholder="e.g. 12875 or Neelachal Express"
                      className="w-full bg-transparent text-[15px] font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-medium focus:outline-none"
                    />
                    {ntesSearching && (
                      <Loader2 className="w-4 h-4 text-[#0C831F] animate-spin shrink-0" />
                    )}
                    {trainQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          setTrainQuery('');
                          setSelectedTrain(null);
                          setNtesSuggestions([]);
                          setShowDropdown(false);
                        }}
                        className="p-1.5 rounded-full bg-slate-200/70 text-slate-500 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* NTES-Style Live Autocomplete Dropdown */}
                  <AnimatePresence>
                    {showDropdown && ntesSuggestions.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.14 }}
                        className="mt-1.5 bg-white border border-slate-200 rounded-[18px] shadow-[0_14px_30px_rgba(15,23,42,0.12)] overflow-hidden divide-y divide-slate-100 max-h-[218px] overflow-y-auto z-30"
                      >
                        {ntesSuggestions.map((t) => (
                          <button
                            key={t.trainNo}
                            type="button"
                            onClick={() => handleSelectNtesTrain(t)}
                            className="w-full flex items-center justify-between px-3.5 py-2.5 text-left hover:bg-emerald-50/75 transition-colors cursor-pointer"
                          >
                            <div className="min-w-0 pr-2">
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-black tracking-wide">
                                  {t.trainNo}
                                </span>
                                <span className="text-[13px] font-extrabold text-slate-900 truncate">
                                  {t.trainName}
                                </span>
                              </div>
                              <p className="text-[10.5px] font-semibold text-slate-500 mt-1 truncate">
                                {t.trainType || 'Express'} • Runs: {t.daysOfRun || 'Scheduled'}
                              </p>
                            </div>
                            <span className="shrink-0 text-[11px] font-black text-[#0C831F] bg-emerald-100/90 px-2.5 py-1 rounded-full">
                              Track →
                            </span>
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Compact Date Selector Pills (Silent Auto default under the hood; Today / Yesterday / Date Picker) */}
                <div className="mt-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {[
                    { key: 0 as DateMode, label: todayOpt.label },
                    { key: -1 as DateMode, label: yesterdayOpt.label },
                  ].map((pill) => {
                    const active = dateMode === pill.key;
                    return (
                      <button
                        key={String(pill.key)}
                        type="button"
                        onClick={() => setDateMode(pill.key)}
                        className={`shrink-0 px-3 py-1 rounded-full text-[11.5px] font-extrabold border transition-all cursor-pointer ${
                          active
                            ? 'bg-emerald-50 border-[#0C831F] border-b-[2px] border-b-[#075813] text-[#0C831F]'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {pill.label}
                      </button>
                    );
                  })}

                  <label
                    className={`relative shrink-0 px-3 py-1 rounded-full text-[11.5px] font-extrabold border transition-all cursor-pointer inline-flex items-center gap-1 ${
                      dateMode === 'custom'
                        ? 'bg-emerald-50 border-[#0C831F] border-b-[2px] border-b-[#075813] text-[#0C831F]'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Calendar className="w-3 h-3" />
                    <span>
                      {dateMode === 'custom' ? isoToShortLabel(customDateIso) : 'Pick Date'}
                    </span>
                    <input
                      type="date"
                      value={customDateIso}
                      min={minDateIso}
                      max={todayIso}
                      onChange={(e) => {
                        if (e.target.value) {
                          setCustomDateIso(e.target.value);
                          setDateMode('custom');
                        }
                      }}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                  </label>
                </div>

                {errorMsg && (
                  <p className="mt-2.5 text-xs font-semibold text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
                    {errorMsg}
                  </p>
                )}

                {/* Bistro 3D Tactile Track CTA Button */}
                <motion.button
                  whileTap={{ scale: 0.985, y: 2 }}
                  type="button"
                  onClick={() => handleCheckLive()}
                  disabled={loading}
                  className="mt-4 w-full h-[54px] rounded-[18px] bg-[#0C831F] hover:bg-[#0A6E1A] text-white font-black text-[15.5px] tracking-[-0.01em] border border-[#075813] border-b-[4px] border-b-[#05450E] shadow-[0_8px_20px_rgba(12,131,31,0.22)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Locating Live Train...</span>
                    </>
                  ) : (
                    <>
                      <span>Track Live Status</span>
                      <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                    </>
                  )}
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Upgraded 2×2 Bistro Quick Tools Grid: Find Train | Coach Position + Contact | RailMadad */}
        <div className="mt-5 px-3">
          <div className="flex items-center justify-between mb-2.5 px-1">
            <p className="text-[10.5px] font-black uppercase tracking-[0.12em] text-slate-400">
              Quick Tools
            </p>
            <span className="text-[10px] font-bold text-[#0C831F]">Tap to open</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {/* Row 1 Left: Find Train */}
            <motion.button
              whileTap={{ scale: 0.96, y: 1.5 }}
              type="button"
              onClick={() => setQuickSheet('find_train')}
              className="bg-white border border-slate-200 border-b-[3px] border-b-slate-300/90 hover:border-emerald-300 rounded-[18px] px-3 py-3 shadow-[0_4px_14px_rgba(15,23,42,0.04)] flex items-center justify-between text-left cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/80 text-[#0C831F] flex items-center justify-center shrink-0">
                  <Search className="w-4 h-4 stroke-[2.5]" />
                </div>
                <div className="min-w-0">
                  <p className="text-[12.5px] font-black text-slate-900 leading-tight truncate">
                    Find Train
                  </p>
                  <p className="text-[10px] text-slate-500 font-semibold truncate">
                    Search name/no.
                  </p>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0 ml-1" />
            </motion.button>

            {/* Row 1 Right: Coach / Bogie Position Tool */}
            <motion.button
              whileTap={{ scale: 0.96, y: 1.5 }}
              type="button"
              onClick={() => setQuickSheet('coach_position')}
              className="bg-white border border-slate-200 border-b-[3px] border-b-slate-300/90 hover:border-amber-300 rounded-[18px] px-3 py-3 shadow-[0_4px_14px_rgba(15,23,42,0.04)] flex items-center justify-between text-left cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0">
                  <Navigation className="w-4 h-4 stroke-[2.4]" />
                </div>
                <div className="min-w-0">
                  <p className="text-[12.5px] font-black text-slate-900 leading-tight truncate">
                    Coach Order
                  </p>
                  <p className="text-[10px] text-slate-500 font-semibold truncate">
                    Bogie position
                  </p>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0 ml-1" />
            </motion.button>

            {/* Row 2 Left: Contact Us */}
            <motion.button
              whileTap={{ scale: 0.96, y: 1.5 }}
              type="button"
              onClick={onOpenContact}
              className="bg-white border border-slate-200 border-b-[3px] border-b-slate-300/90 hover:border-sky-300 rounded-[18px] px-3 py-3 shadow-[0_4px_14px_rgba(15,23,42,0.04)] flex items-center justify-between text-left cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200/80 text-sky-600 flex items-center justify-center shrink-0">
                  <Headphones className="w-4 h-4 stroke-[2.5]" />
                </div>
                <div className="min-w-0">
                  <p className="text-[12.5px] font-black text-slate-900 leading-tight truncate">
                    Contact Us
                  </p>
                  <p className="text-[10px] text-slate-500 font-semibold truncate">
                    Help &amp; WhatsApp
                  </p>
                </div>
              </div>
              <span className="text-[8.5px] font-black text-sky-700 bg-sky-50 border border-sky-200/70 px-1.5 py-0.5 rounded shrink-0 ml-1">
                24×7
              </span>
            </motion.button>

            {/* Row 2 Right: Official RailMadad 139 Railway Assistance */}
            <motion.button
              whileTap={{ scale: 0.96, y: 1.5 }}
              type="button"
              onClick={() => setQuickSheet('rail_madad')}
              className="bg-white border border-slate-200 border-b-[3px] border-b-slate-300/90 hover:border-rose-300 rounded-[18px] px-3 py-3 shadow-[0_4px_14px_rgba(15,23,42,0.04)] flex items-center justify-between text-left cursor-pointer transition-all"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-4 h-4 stroke-[2.4]" />
                </div>
                <div className="min-w-0">
                  <p className="text-[12.5px] font-black text-slate-900 leading-tight truncate">
                    RailMadad
                  </p>
                  <p className="text-[10px] text-slate-500 font-semibold truncate">
                    139 Helpline
                  </p>
                </div>
              </div>
              <span className="text-[9px] font-black uppercase text-rose-700 bg-rose-50 border border-rose-200/80 px-1.5 py-0.5 rounded shrink-0 ml-1">
                139
              </span>
            </motion.button>
          </div>

          <div className="mt-3 flex justify-center">
            <motion.button
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={() => openInstagramDirect(publicConfig.instagram_url)}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-pink-200/80 text-pink-700 text-[11px] font-black shadow-2xs cursor-pointer"
            >
              <Instagram className="w-3.5 h-3.5" />
              <span>Follow @railquick on Instagram</span>
            </motion.button>
          </div>
        </div>
        {/* Verified Passenger Reviews Swipeable + Smooth Continuous Carousel */}
        <div className="mt-10">
          <div className="px-3.5 flex items-center justify-between mb-2.5">
            <div>
              <p className="text-[10.5px] font-black uppercase tracking-[0.12em] text-slate-400">
                Passenger Reviews
              </p>
              <p className="text-[12.5px] font-black text-slate-900 mt-0.5">
                Loved by 1,20,000+ Travellers
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-[#0C831F] px-2.5 py-1 rounded-full text-[11px] font-black">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0C831F]" />
              <span>Verified Travellers</span>
            </div>
          </div>

          <ReviewsCarousel />
        </div>
      </div>

      {/* Blinkit-Style Polished Signature Footer */}
      <div className="mt-8 px-5 pt-5 pb-3 select-none">
        <p className="text-[31px] font-black leading-[1.03] tracking-[-0.04em] text-slate-300">
          India&apos;s train
          <br />
          delivery
        </p>
        <div className="mt-3.5 pt-3 border-t border-slate-200/75 flex items-center gap-1.5 text-[11.5px] font-bold text-slate-400">
          <span>Crafted with</span>
          <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
          <span>for passengers</span>
        </div>
      </div>

      {/* Quick Sheets Modal */}
      <AnimatePresence>
        {quickSheet && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end justify-center"
            onClick={() => setQuickSheet(null)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] bg-white rounded-t-[28px] p-5 max-h-[82dvh] flex flex-col shadow-2xl"
            >
              <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-3" />

              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-[18px] font-black text-slate-900 tracking-tight">
                    {quickSheet === 'find_train'
                      ? 'Find Your Train'
                      : quickSheet === 'coach_position'
                        ? 'Coach & Bogie Position'
                        : 'RailMadad • 139 Helpline'}
                  </h3>
                  <p className="text-[11.5px] font-semibold text-slate-500 mt-0.5">
                    {quickSheet === 'find_train'
                      ? 'Search live train schedule & route'
                      : quickSheet === 'coach_position'
                        ? 'See exact Vande Bharat coach sequence & bogie positions'
                        : '24×7 Indian Railways official helpline'}
                  </p>
                </div>
                <button
                  onClick={() => setQuickSheet(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {quickSheet === 'rail_madad' ? (
                <div className="space-y-3 pb-2">
                  <div className="rounded-2xl bg-rose-50 border border-rose-200/80 p-3 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <ShieldAlert className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-black text-slate-900">
                        Emergency &amp; Rail Aid (139)
                      </p>
                      <p className="text-[10.5px] font-semibold text-slate-600 leading-snug">
                        Official 24×7 helpline for security, medical &amp; coach help.
                      </p>
                    </div>
                  </div>

                  <a
                    href="tel:139"
                    className="w-full h-[50px] rounded-2xl bg-[#0C831F] hover:bg-[#0A6E1A] border border-[#075813] border-b-[4px] border-b-[#05450E] text-white font-black text-sm flex items-center justify-center gap-2 shadow-sm"
                  >
                    <PhoneCall className="w-4 h-4" />
                    <span>Dial 139 RailMadad Helpline</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => openExternalDirect('https://railmadad.indianrailways.gov.in')}
                    className="w-full h-[46px] rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 border-b-[3px] border-b-slate-300 py-3 px-4 flex items-center justify-center gap-2 text-xs font-black text-slate-800 cursor-pointer"
                  >
                    <ExternalLink className="w-4 h-4 text-rose-600" />
                    <span>Open Official RailMadad Portal</span>
                  </button>
                </div>
              ) : quickSheet === 'coach_position' ? (
                <div className="space-y-3.5 overflow-y-auto pb-2">
                  <form onSubmit={handleCheckCoachPosition} className="space-y-2.5">
                    <div className="grid grid-cols-3 gap-2">
                      <div className="col-span-2 flex items-center gap-2 bg-slate-100 border border-slate-200/80 focus-within:border-[#0C831F] focus-within:bg-white rounded-2xl px-3 h-11 transition-all">
                        <TrainFront className="w-4 h-4 text-[#0C831F] shrink-0" />
                        <input
                          value={coachTrainNo}
                          onChange={(e) => {
                            setCoachError(null);
                            setCoachTrainNo(e.target.value.replace(/\D/g, '').slice(0, 5));
                          }}
                          inputMode="numeric"
                          placeholder="5-digit Train No."
                          className="w-full bg-transparent text-xs font-black text-slate-900 placeholder:text-slate-400 focus:outline-none"
                        />
                      </div>
                      <input
                        value={coachHighlight}
                        onChange={(e) => setCoachHighlight(e.target.value.toUpperCase().slice(0, 5))}
                        placeholder="Coach (B5)"
                        className="h-11 rounded-2xl bg-slate-100 border border-slate-200/80 focus:border-[#0C831F] focus:bg-white px-3 text-xs font-black text-slate-900 placeholder:text-slate-400 uppercase text-center focus:outline-none"
                      />
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.97, y: 1.5 }}
                      type="submit"
                      disabled={coachLoading}
                      className="w-full h-11 rounded-2xl bg-[#0C831F] hover:bg-[#0A6E1A] border border-[#075813] border-b-[4px] border-b-[#05450E] text-white font-black text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      {coachLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Loading Rake &amp; Bogies...</span>
                        </>
                      ) : (
                        <>
                          <Navigation className="w-3.5 h-3.5" />
                          <span>Check Bogie Position</span>
                        </>
                      )}
                    </motion.button>
                  </form>

                  {coachError && (
                    <p className="text-xs font-bold text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
                      {coachError}
                    </p>
                  )}

                  {coachResult && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[10.5px] font-black text-[#0C831F] uppercase">
                            #{coachResult.trainNumber} • {coachResult.date}
                          </p>
                          <p className="text-sm font-black text-slate-900 leading-tight">
                            {coachResult.trainName}
                          </p>
                        </div>
                        <span className="text-[10px] font-black bg-white border border-slate-200 px-2 py-0.5 rounded-full text-slate-700 shrink-0">
                          {coachResult.coaches.length > 0
                            ? `${coachResult.coaches.length} Bogies`
                            : 'No Rake Data'}
                        </span>
                      </div>

                      {coachResult.coaches.length === 0 ? (
                        <p className="text-xs font-semibold text-slate-500 py-2">
                          Coach composition was not supplied by upstream NTES for this run yet. Tap below for full route timeline.
                        </p>
                      ) : (
                        <>
                          <div className="flex items-center justify-between text-[10px] font-black text-slate-500 px-0.5 mb-1">
                            <span>← Engine (Front)</span>
                            <span>Guard (Rear) →</span>
                          </div>

                          <TrainCoachDiagram
                            coaches={coachResult.coaches}
                            highlightCoach={coachHighlight.trim() ? coachHighlight : undefined}
                            trainNumber={coachResult.trainNumber}
                            compact
                          />
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setQuickSheet(null);
                          onLiveResolved(coachResult.fullJourney);
                        }}
                        className="w-full h-10 rounded-xl bg-slate-900 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>Open Full Live Status</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </motion.div>
                  )}
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2.5 bg-slate-100 border border-slate-200/80 focus-within:border-[#0C831F] focus-within:bg-white rounded-[16px] px-3.5 h-12 transition-all">
                    <Search className="w-4 h-4 text-[#0C831F]" />
                    <input
                      autoFocus
                      value={findQuery}
                      onChange={(e) => handleSearchTrain(e.target.value)}
                      placeholder="Type train name or number (e.g. Sapt Kranti)"
                      className="w-full bg-transparent text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    />
                    {findQuery && (
                      <button
                        type="button"
                        onClick={() => handleSearchTrain('')}
                        className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="mt-3 overflow-y-auto flex-1 space-y-2.5 pr-0.5">
                    {findLoading && (
                      <div className="flex items-center justify-center py-10 text-slate-400 text-sm gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-[#0C831F]" /> Searching
                        Indian Railways...
                      </div>
                    )}
                    {!findLoading && findQuery.length < 2 && (
                      <div className="text-center py-8 px-4">
                        <p className="text-xs font-semibold text-slate-400">
                          Start typing at least 2 characters like{' '}
                          <span className="text-slate-700 font-bold">12875</span>,{' '}
                          <span className="text-slate-700 font-bold">Sapt Kranti</span>, or{' '}
                          <span className="text-slate-700 font-bold">Rajdhani</span>.
                        </p>
                      </div>
                    )}
                    {!findLoading && findQuery.length >= 2 && findResults.length === 0 && (
                      <p className="text-center text-sm font-semibold text-slate-400 py-8">
                        No matching trains found.
                      </p>
                    )}
                    {findResults.map((t) => (
                      <motion.button
                        whileTap={{ scale: 0.98 }}
                        key={t.trainNo}
                        onClick={() => {
                          setQuickSheet(null);
                          setActiveTab('live');
                          handleSelectNtesTrain(t);
                        }}
                        className="w-full flex items-center justify-between p-3.5 rounded-[18px] bg-slate-50 hover:bg-emerald-50/70 border border-slate-200/80 border-b-[2px] border-b-slate-300/80 text-left transition-all cursor-pointer"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-black">
                              {t.trainNo}
                            </span>
                            <p className="font-extrabold text-[13.5px] text-slate-900 truncate">
                              {t.trainName}
                            </p>
                          </div>
                          <p className="text-[11px] font-semibold text-slate-500 mt-1">
                            {t.trainType || 'Express'} • Runs: {t.daysOfRun || 'Scheduled'}
                          </p>
                        </div>
                        <span className="shrink-0 text-[11px] font-black text-[#0C831F] bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-full">
                          Track →
                        </span>
                      </motion.button>
                    ))}
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
