import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown,
  User as UserIcon,
  Instagram,
  Headphones,
  BellRing,
  Ticket,
  TrainFront,
  Users,
  Sparkles,
  X,
} from 'lucide-react';
import type { JourneyContext, PublicConfig, UserProfile } from '../types';
import { openInstagramDirect } from '../lib/supabase';
import { useBackHandler } from '../lib/backHandler';

interface ComingSoonScreenProps {
  user: UserProfile;
  journey: JourneyContext;
  publicConfig: PublicConfig;
  onOpenAccount: () => void;
  onOpenContact: () => void;
  onOpenLiveStatus: () => void;
  onSwitchTrain: () => void;
}

export const ComingSoonScreen: React.FC<ComingSoonScreenProps> = ({
  user,
  journey,
  publicConfig,
  onOpenAccount,
  onOpenContact,
  onOpenLiveStatus,
  onSwitchTrain,
}) => {
  const [requested, setRequested] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [pnrMenuOpen, setPnrMenuOpen] = useState(false);

  useBackHandler(
    pnrMenuOpen,
    () => {
      setPnrMenuOpen(false);
      return true;
    },
    32
  );

  const handleRequestTrain = async () => {
    if (!requested) {
      setRequested(true);
      try {
        await fetch('/api/train-request', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: user.id,
            user_email: user.email,
            train_number: journey.trainNumber,
            train_name: journey.trainName,
            station_code: journey.boardingCode || journey.destinationCode || 'OTHER',
            station_name: journey.boardingName || journey.destinationName || 'Outside ANVT',
            pnr_number: journey.pnr || null,
          }),
        });
      } catch {}
    }
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2400);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="min-h-dvh w-full relative overflow-hidden bg-white text-[#0F172A] flex flex-col justify-between"
    >
      {/* Full-bleed Indian Railway Delivery Partner Portrait with Branded Polo & Kraft Paper Bag */}
      <img
        src="/assets/coming-soon-bg.jpg"
        alt="RailQuick Delivery Partner on Platform"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
      />
      {/* Gentle Realistic Drifting Morning Clouds in Top Sky Layer */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[36%] overflow-hidden z-[1]">
        <motion.div
          animate={{ x: ['-25%', '115%'] }}
          transition={{ duration: 42, repeat: Infinity, ease: 'linear' }}
          className="absolute top-6 left-0 w-56 h-20 rounded-full bg-white/55 blur-xl"
        />
        <motion.div
          animate={{ x: ['110%', '-30%'] }}
          transition={{ duration: 54, repeat: Infinity, ease: 'linear' }}
          className="absolute top-16 left-0 w-72 h-24 rounded-full bg-white/45 blur-2xl"
        />
        <motion.div
          animate={{ x: ['-15%', '105%'] }}
          transition={{ duration: 64, repeat: Infinity, ease: 'linear' }}
          className="absolute top-28 left-0 w-48 h-16 rounded-full bg-white/40 blur-xl"
        />
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-52 bg-gradient-to-b from-white/75 via-white/30 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-white via-white/95 to-transparent" />

      {/* Smooth "You're in!" Toast Pill */}
      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ opacity: 0, y: -22, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#0F172A] text-white px-4 py-1.5 rounded-full shadow-lg flex items-center gap-2 text-xs font-extrabold"
          >
            <span className="w-2 h-2 rounded-full bg-[#4ADE80]" />
            <span>You&apos;re in!</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Header with Clean Unstyled "Unserviceable area" Typography (No Change PNR pill; tap still opens selector sheet) */}
      <div className="relative z-10 px-4 pt-3.5">
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => setPnrMenuOpen(true)}
            className="text-left group cursor-pointer max-w-[78%]"
          >
            <h1 className="text-[19px] font-black tracking-[-0.025em] text-[#0F172A] leading-tight">
              Unserviceable area
            </h1>
            <div className="mt-0.5 flex items-center gap-1 text-[12.5px] font-bold text-slate-700">
              <span className="truncate">
                {journey.trainName} (#{journey.trainNumber})
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            </div>
          </button>

          <button
            onClick={onOpenAccount}
            className="w-9 h-9 rounded-full bg-white/95 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0 cursor-pointer shadow-xs"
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
          </button>
        </div>

        {/* Bistro Tactile 3D Button Typography Over Morning Clouds Sky */}
        <motion.div
          initial={{ y: 8, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.06 }}
          className="mt-6 flex flex-col items-center text-center select-none"
        >
          {/* Compact Social Proof */}
          <div className="mb-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/80 backdrop-blur-xs shadow-2xs">
            <Users className="w-2.5 h-2.5 text-[#0C831F] shrink-0" />
            <span className="text-[9.5px] font-black text-slate-800 tracking-tight">
              1,20,000+ people trusted us
            </span>
          </div>

          {/* Editorial Display Typography Over Morning Clouds Sky (Non-Button Aesthetic) */}
          <div className="flex flex-col items-center">
            <span className="text-[26px] font-black tracking-[-0.03em] text-[#0F172A] leading-none drop-shadow-[0_2px_10px_rgba(255,255,255,0.95)]">
              COMING SOON
            </span>
            <span className="mt-1 text-[11px] font-black tracking-[0.22em] text-slate-700 uppercase">
              to your train
            </span>
          </div>

          {/* Styled Single-Line Editorial Copy (NO Box/Card) */}
          <p className="mt-3 whitespace-nowrap text-[12px] font-extrabold text-slate-900 tracking-[-0.01em] drop-shadow-[0_1px_5px_rgba(255,255,255,0.98)]">
            We are currently serving in{' '}
            <span className="text-[#0C831F] font-black underline decoration-[#0C831F]/45 decoration-2 underline-offset-4">
              Anand Vihar, Delhi
            </span>
            .
          </p>
        </motion.div>
      </div>

      {/* Bottom Primary CTA + Compact Help/Updates Row */}
      <div className="relative z-10 px-4 pb-5 pt-3">

        <motion.button
          whileTap={{ scale: 0.97, y: 1.5 }}
          transition={{ type: 'spring', stiffness: 460, damping: 24 }}
          onClick={handleRequestTrain}
          className={`w-full h-[46px] rounded-[16px] font-black text-[13.5px] shadow-[0_10px_22px_rgba(12,131,31,0.28)] border border-[#075813] border-b-[4px] border-b-[#05450E] flex items-center justify-center gap-2 cursor-pointer transition-colors ${
            requested
              ? 'bg-[#0A6B19] text-white'
              : 'bg-[#0C831F] hover:bg-[#0A6F1A] text-white'
          }`}
        >
          <BellRing className="w-4 h-4 shrink-0" />
          <span>
            {requested ? "You're In — Route Requested" : 'Request RailQuick in your train'}
          </span>
        </motion.button>

        <div className="mt-2 grid grid-cols-2 gap-2">
          <motion.button
            whileTap={{ scale: 0.96, y: 1 }}
            type="button"
            onClick={() => openInstagramDirect(publicConfig.instagram_url)}
            className="h-[36px] rounded-xl bg-white/95 backdrop-blur border border-slate-200 border-b-[3px] border-b-slate-300 text-[#0F172A] px-2.5 flex items-center justify-center gap-1.5 text-[11px] font-black shadow-xs cursor-pointer"
          >
            <Instagram className="w-3.5 h-3.5 text-pink-600 shrink-0" />
            <span>Get Updates</span>
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.96, y: 1 }}
            type="button"
            onClick={onOpenContact}
            className="h-[36px] rounded-xl bg-white/95 backdrop-blur border border-slate-200 border-b-[3px] border-b-slate-300 text-[#0F172A] px-2.5 flex items-center justify-center gap-1.5 text-[11px] font-black shadow-xs cursor-pointer"
          >
            <Headphones className="w-3.5 h-3.5 text-[#0C831F] shrink-0" />
            <span>Need Help?</span>
          </motion.button>
        </div>
      </div>

      {/* Interactive "Change Your PNR / Route" Action Sheet on Tapping Top Bar */}
      <AnimatePresence>
        {pnrMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end justify-center"
            onClick={() => setPnrMenuOpen(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] bg-white rounded-t-[28px] p-5 space-y-3.5 shadow-2xl"
            >
              <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto" />
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10.5px] font-black uppercase tracking-wider text-[#0C831F]">
                    Selected Journey
                  </p>
                  <h3 className="text-[17px] font-black text-slate-900 mt-0.5">
                    {journey.trainName} (#{journey.trainNumber})
                  </h3>
                  <p className="text-xs font-semibold text-slate-500 mt-0.5">
                    {journey.pnr ? `PNR ${journey.pnr} • ` : ''}
                    {journey.serviceability?.reason || 'Not halting at Anand Vihar (ANVT)'}
                  </p>
                </div>
                <button
                  onClick={() => setPnrMenuOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setPnrMenuOpen(false);
                    onSwitchTrain();
                  }}
                  className="w-full h-[50px] rounded-2xl bg-[#0C831F] hover:bg-[#0A6E1A] border border-[#075813] border-b-[4px] border-b-[#05450E] text-white font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Ticket className="w-4 h-4" />
                  <span>Change Your PNR / Train</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPnrMenuOpen(false);
                    onOpenLiveStatus();
                  }}
                  className="w-full h-[46px] rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <TrainFront className="w-4 h-4 text-[#0C831F]" />
                  <span>View Live Train Status</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
