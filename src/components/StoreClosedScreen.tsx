import React from 'react';
import { motion } from 'framer-motion';
import { Store, Clock, TrainFront, Headphones, User as UserIcon } from 'lucide-react';
import type { JourneyContext, StoreSettings, UserProfile } from '../types';

interface StoreClosedScreenProps {
  user: UserProfile;
  journey: JourneyContext;
  storeSettings: StoreSettings;
  onOpenAccount: () => void;
  onOpenLiveStatus: () => void;
  onOpenContact: () => void;
  onSwitchTrain: () => void;
}

export const StoreClosedScreen: React.FC<StoreClosedScreenProps> = ({
  user,
  journey,
  storeSettings,
  onOpenAccount,
  onOpenLiveStatus,
  onOpenContact,
  onSwitchTrain,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-dvh w-full bg-[#0C0F14] text-white flex flex-col justify-between p-5"
    >
      {/* Top Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400">
            RailQuick at {storeSettings.station_code}
          </p>
          <h1 className="text-xl font-extrabold text-white">{journey.trainName}</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Train #{journey.trainNumber} • {journey.coach}, {journey.seatNumber}
          </p>
        </div>

        <button
          onClick={onOpenAccount}
          className="w-9 h-9 rounded-full bg-[#1C212C] border border-white/15 overflow-hidden flex items-center justify-center cursor-pointer"
        >
          {user.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.fullName} className="w-full h-full object-cover" />
          ) : (
            <UserIcon className="w-4 h-4 text-slate-300" />
          )}
        </button>
      </div>

      {/* Center Store Closed Card */}
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="my-auto rounded-[28px] bg-[#161A22] border border-white/[0.08] p-7 text-center shadow-2xl"
      >
        <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
          <Store className="w-8 h-8" />
        </div>

        <h2 className="mt-5 text-[24px] font-extrabold tracking-tight text-white">
          {storeSettings.closed_message || 'The store was closed'}
        </h2>
        <p className="mt-2 text-sm text-slate-400 leading-relaxed">
          Our <strong className="text-slate-200">{storeSettings.station_name} ({storeSettings.station_code})</strong> hub is currently offline.
        </p>

        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/[0.05] border border-white/10 px-4 py-2 text-xs font-semibold text-slate-300">
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          <span>Operating Hours: {storeSettings.open_hours}</span>
        </div>

        <div className="mt-5 flex items-center justify-center gap-2 text-[11px] font-bold text-emerald-400">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>Auto-updating live when store reopens</span>
        </div>

        <div className="mt-6 space-y-2.5">
          <button
            onClick={onOpenLiveStatus}
            className="w-full h-11 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-bold text-white flex items-center justify-center gap-2 cursor-pointer"
          >
            <TrainFront className="w-4 h-4 text-emerald-400" />
            <span>View Live Train Status</span>
          </button>
          <button
            onClick={onSwitchTrain}
            className="w-full h-11 rounded-xl bg-white/[0.05] hover:bg-white/10 text-xs font-semibold text-slate-300 cursor-pointer"
          >
            Check Another PNR / Train
          </button>
        </div>
      </motion.div>

      <div className="text-center pb-2">
        <button
          onClick={onOpenContact}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white underline cursor-pointer"
        >
          <Headphones className="w-3.5 h-3.5" />
          <span>Need help? Contact RailQuick</span>
        </button>
      </div>
    </motion.div>
  );
};
