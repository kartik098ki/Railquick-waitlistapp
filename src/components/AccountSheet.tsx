import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  User as UserIcon,
  ReceiptText,
  TrainFront,
  Headphones,
  Instagram,
  LogOut,
  ChevronRight,
  Ticket,
  FileText,
  Sun,
  Moon,
  Bell,
  Phone,
  Check,
  Loader2,
  Pencil,
  ShoppingBag,
} from 'lucide-react';
import type { AppTheme, JourneyContext, OrderRecord, PublicConfig, UserProfile } from '../types';
import { openInstagramDirect } from '../lib/supabase';
import { LegalPolicySheet } from './LegalPolicySheet';

interface AccountSheetProps {
  open: boolean;
  onClose: () => void;
  theme: AppTheme;
  allowThemeToggle?: boolean;
  onToggleTheme: (next: AppTheme) => void;
  user: UserProfile;
  journey: JourneyContext | null;
  orders: OrderRecord[];
  ordersCount: number;
  publicConfig: PublicConfig;
  onSaveProfile?: (name: string, phone: string) => Promise<{ ok: boolean; error?: string }>;
  onViewOrders: () => void;
  onViewLiveStatus: () => void;
  onSwitchTrain: () => void;
  onOpenContact: () => void;
  onSignOut: () => void;
}

function extractTenDigits(val?: string | null): string {
  const digits = (val || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length > 10) return digits.slice(-10);
  return digits;
}

export const AccountSheet: React.FC<AccountSheetProps> = ({
  open,
  onClose,
  theme,
  allowThemeToggle = true,
  onToggleTheme,
  user,
  journey,
  orders,
  ordersCount,
  publicConfig,
  onSaveProfile,
  onViewOrders,
  onViewLiveStatus,
  onSwitchTrain,
  onOpenContact,
  onSignOut,
}) => {
  const isDark = theme === 'dark';
  const [subView, setSubView] = useState<'main' | 'orders'>('main');
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [legalMode, setLegalMode] = useState<'privacy' | 'terms' | null>(null);
  const [orderAlerts, setOrderAlerts] = useState(() => {
    try {
      return window.localStorage.getItem('rq_order_alerts') !== '0';
    } catch {
      return true;
    }
  });
  const [editingProfile, setEditingProfile] = useState(false);
  const [nameInput, setNameInput] = useState(user.fullName || '');
  const [phoneInput, setPhoneInput] = useState(extractTenDigits(user.phone));
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [profileSavedToast, setProfileSavedToast] = useState(false);

  useEffect(() => {
    if (!editingProfile) {
      setNameInput(user.fullName || '');
      setPhoneInput(extractTenDigits(user.phone));
    }
    if (!open) {
      setSubView('main');
      setConfirmLogout(false);
      setLegalMode(null);
      setEditingProfile(false);
      setProfileErr(null);
    }
  }, [user.phone, user.fullName, open, editingProfile]);

  const startEditing = () => {
    setNameInput(user.fullName || '');
    setPhoneInput(extractTenDigits(user.phone));
    setProfileErr(null);
    setEditingProfile(true);
  };

  const cancelEditing = () => {
    setEditingProfile(false);
    setProfileErr(null);
  };

  const toggleAlerts = () => {
    setOrderAlerts((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('rq_order_alerts', next ? '1' : '0');
      } catch {}
      return next;
    });
  };

  const handleSaveProfile = async () => {
    if (!onSaveProfile || savingProfile) return;
    const name = nameInput.trim().replace(/\s+/g, ' ');
    const digits = phoneInput.replace(/\D/g, '');
    if (name.length < 2) {
      setProfileErr('Please enter your name.');
      return;
    }
    if (digits.length !== 10) {
      setProfileErr('Please enter a valid 10-digit mobile number.');
      return;
    }
    setSavingProfile(true);
    setProfileErr(null);
    const res = await onSaveProfile(name, digits);
    setSavingProfile(false);
    if (!res.ok) {
      setProfileErr(res.error || 'Could not save. Please try again.');
      return;
    }
    setEditingProfile(false);
    setProfileSavedToast(true);
    setTimeout(() => setProfileSavedToast(false), 2400);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-black/60 flex justify-center"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 36, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 36, opacity: 0 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-[430px] min-h-dvh overflow-y-auto flex flex-col justify-between ${
              isDark ? 'bg-[#0C0F14] text-white' : 'bg-[#F3F5F7] text-[#0F172A]'
            }`}
          >
            <div>
              {/* Blinkit / Bistro Clean Top Header (No Verified Badge) */}
              <div
                className={`sticky top-0 z-10 px-4 py-4 border-b flex items-center justify-between ${
                  isDark
                    ? 'bg-[#131720]/95 border-white/[0.08]'
                    : 'bg-white/95 border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)]'
                } backdrop-blur`}
              >
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      if (subView === 'orders') setSubView('main');
                      else onClose();
                    }}
                    className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                      isDark
                        ? 'bg-white/10 hover:bg-white/15 text-white'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                    }`}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div>
                    <h2 className="text-[17px] font-black tracking-tight leading-none">
                      {subView === 'orders' ? 'Your orders' : 'Your account'}
                    </h2>
                    <p className="text-[11px] font-semibold text-slate-400 mt-1">
                      {subView === 'orders'
                        ? 'Track seat deliveries & past bookings'
                        : 'Profile, phone & rail preferences'}
                    </p>
                  </div>
                </div>
              </div>

              {subView === 'orders' ? (
                <div className="p-4 space-y-3.5">
                  {orders.length === 0 ? (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`rounded-[26px] border p-7 text-center ${
                        isDark
                          ? 'bg-[#161B24] border-white/[0.08]'
                          : 'bg-white border-slate-200/80 shadow-xs'
                      }`}
                    >
                      <div
                        className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center ${
                          isDark ? 'bg-emerald-500/15' : 'bg-emerald-50 border border-emerald-100'
                        }`}
                      >
                        <ShoppingBag className="w-8 h-8 text-[#0C831F]" />
                      </div>
                      <h3 className="mt-4 text-[17px] font-black tracking-tight">
                        You didn&apos;t place an order yet
                      </h3>
                      <p className="mt-1.5 text-xs font-medium text-slate-400 leading-relaxed max-w-[260px] mx-auto">
                        Travel essentials, chilled beverages &amp; fresh cafe bites delivered to your train seat will show up here.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          if (journey?.serviceability?.isArrivingAtAnvt) {
                            onClose();
                            onViewOrders();
                          } else {
                            onClose();
                            onSwitchTrain();
                          }
                        }}
                        className="mt-5 px-5 py-2.5 rounded-2xl bg-[#0C831F] hover:bg-[#0A6F1A] border border-[#075813] border-b-[4px] border-b-[#05450E] active:border-b-[2px] text-white text-xs font-black cursor-pointer"
                      >
                        {journey?.serviceability?.isArrivingAtAnvt
                          ? 'Explore ANVT Store'
                          : 'Check PNR / Train Status'}
                      </button>
                    </motion.div>
                  ) : (
                    orders.map((ord) => (
                      <div
                        key={ord.id || ord.order_code}
                        className={`rounded-[22px] border p-4 space-y-2.5 ${
                          isDark
                            ? 'bg-[#161B24] border-white/[0.08]'
                            : 'bg-white border-slate-200/80 shadow-2xs'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-[11px] font-black uppercase tracking-wider text-[#0C831F]">
                              {ord.order_code}
                            </p>
                            <p className="text-[13.5px] font-black mt-0.5">{ord.train_name}</p>
                            <p className="text-[11px] font-semibold text-slate-400">
                              Train #{ord.train_number} • Coach {ord.coach} • Seat {ord.seat_number}
                            </p>
                          </div>
                          <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-[#0C831F] border border-emerald-500/30 text-[10px] font-black uppercase">
                            {ord.status.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <div
                          className={`pt-2.5 border-t flex items-center justify-between text-xs font-bold ${
                            isDark ? 'border-white/[0.06]' : 'border-slate-100'
                          }`}
                        >
                          <span className="text-slate-400">
                            {Array.isArray(ord.items) ? ord.items.reduce((s, i) => s + (i.quantity || 1), 0) : 0} items •{' '}
                            {ord.payment_method}
                          </span>
                          <span className="text-[14px] font-black">₹{ord.grand_total}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : (

              <div className="p-3.5 space-y-4">
                {/* Profile Card — Edit lives at the TOP (name + mobile number editable together) */}
                <div
                  className={`rounded-[24px] border overflow-hidden ${
                    isDark
                      ? 'bg-[#161B24] border-white/[0.08]'
                      : 'bg-white border-slate-200/80 shadow-xs'
                  }`}
                >
                  <div className="p-4">
                    <div className="flex items-start gap-3.5">
                      <div className="w-14 h-14 rounded-full bg-emerald-500/15 border-2 border-[#0C831F]/50 overflow-hidden flex items-center justify-center shrink-0">
                        {user.avatarUrl ? (
                          <img
                            src={user.avatarUrl}
                            alt={user.fullName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <UserIcon className="w-6 h-6 text-[#0C831F]" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-[17.5px] font-black truncate">{user.fullName}</h3>
                        <p className="text-xs font-medium text-slate-400 truncate mt-0.5">{user.email}</p>
                        {!editingProfile && (
                          <button
                            type="button"
                            onClick={startEditing}
                            className={`mt-1.5 inline-flex items-center gap-1.5 text-[11.5px] font-extrabold px-2.5 py-0.5 rounded-full border cursor-pointer ${
                              user.phone
                                ? 'text-[#0C831F] bg-emerald-500/12 border-emerald-500/25'
                                : 'text-amber-600 bg-amber-500/10 border-amber-500/30'
                            }`}
                          >
                            <Phone className="w-3 h-3" />
                            <span>{user.phone ? extractTenDigits(user.phone) : 'Add mobile number'}</span>
                          </button>
                        )}
                      </div>
                      {!editingProfile && (
                        <button
                          type="button"
                          onClick={startEditing}
                          aria-label="Edit profile"
                          className={`shrink-0 h-8 px-3 rounded-xl border text-[11.5px] font-black flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform ${
                            isDark
                              ? 'bg-white/10 border-white/15 text-slate-100'
                              : 'bg-white border-slate-200 text-slate-700 shadow-2xs'
                          }`}
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                      )}
                    </div>

                    {editingProfile && (
                      <div className="mt-4 space-y-3">
                        <div>
                          <label className="text-[10.5px] font-black uppercase tracking-wider text-slate-400">
                            Name
                          </label>
                          <input
                            type="text"
                            value={nameInput}
                            maxLength={40}
                            autoComplete="name"
                            onChange={(e) => {
                              setProfileErr(null);
                              setNameInput(e.target.value);
                            }}
                            placeholder="Your name"
                            className={`mt-1 w-full h-11 px-3 rounded-xl border text-[13.5px] font-bold focus:outline-none focus:border-[#0C831F] ${
                              isDark
                                ? 'bg-[#0C0F14] border-white/15 text-white'
                                : 'bg-white border-slate-200 text-slate-900'
                            }`}
                          />
                        </div>
                        <div>
                          <label className="text-[10.5px] font-black uppercase tracking-wider text-slate-400">
                            Mobile number
                          </label>
                          <input
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            autoComplete="tel-national"
                            value={phoneInput}
                            onChange={(e) => {
                              setProfileErr(null);
                              setPhoneInput(e.target.value.replace(/\D/g, '').slice(0, 10));
                            }}
                            placeholder="10-digit mobile number"
                            className={`mt-1 w-full h-11 px-3 rounded-xl border text-[13.5px] font-bold tracking-wide focus:outline-none focus:border-[#0C831F] ${
                              isDark
                                ? 'bg-[#0C0F14] border-white/15 text-white'
                                : 'bg-white border-slate-200 text-slate-900'
                            }`}
                          />
                        </div>
                        {profileErr && (
                          <p className="text-[11px] font-semibold text-red-500">{profileErr}</p>
                        )}
                        <div className="flex items-center gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={cancelEditing}
                            className={`h-10 px-4 rounded-xl border text-xs font-black cursor-pointer ${
                              isDark
                                ? 'bg-white/10 border-white/15 text-slate-200'
                                : 'bg-white border-slate-200 text-slate-600'
                            }`}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={savingProfile}
                            onClick={handleSaveProfile}
                            className="flex-1 h-10 rounded-xl bg-[#0C831F] border-b-[3px] border-[#05450E] text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                          >
                            {savingProfile ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                            <span>Save changes</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {profileSavedToast && (
                      <p className="mt-2.5 text-[11px] font-bold text-[#0C831F]">
                        ✓ Profile updated
                      </p>
                    )}
                  </div>
                </div>

                {/* Active Journey Card */}
                {journey && (
                  <div
                    className={`rounded-[22px] px-4 py-3.5 border flex items-center justify-between gap-2 ${
                      isDark
                        ? 'bg-[#161B24] border-white/[0.08]'
                        : 'bg-white border-slate-200/80 shadow-2xs'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[10px] font-black uppercase tracking-wider text-[#0C831F]">
                        Current Journey
                      </p>
                      <p className="text-sm font-black truncate mt-0.5">{journey.trainName}</p>
                      <p className="text-xs font-medium text-slate-400">
                        Coach {journey.coach.replace(/^Coach\s*/i, '')} • Seat {journey.seatNumber}
                        {journey.pnr ? ` • PNR ${journey.pnr}` : ''}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        onClose();
                        onSwitchTrain();
                      }}
                      className="shrink-0 text-xs font-black text-[#0C831F] bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 rounded-xl cursor-pointer"
                    >
                      Switch
                    </button>
                  </div>
                )}

                {/* Blinkit-Style 3 Quick Action Cards */}
                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    onClick={() => setSubView('orders')}
                    className={`rounded-[20px] border border-b-[3px] py-3.5 px-2 flex flex-col items-center gap-1.5 cursor-pointer active:scale-[0.97] transition-transform ${
                      isDark
                        ? 'bg-[#161B24] border-white/[0.08] border-b-black/60'
                        : 'bg-white border-slate-200/80 border-b-slate-300/80 shadow-2xs'
                    }`}
                  >
                    <div className="relative">
                      <ReceiptText className="w-5 h-5 text-[#0C831F]" />
                      {ordersCount > 0 && (
                        <span className="absolute -top-1.5 -right-2 px-1 rounded-full bg-[#0C831F] text-white text-[9px] font-black">
                          {ordersCount}
                        </span>
                      )}
                    </div>
                    <span className="text-[12px] font-extrabold">Your orders</span>
                  </button>

                  <button
                    onClick={() => {
                      onClose();
                      onViewLiveStatus();
                    }}
                    className={`rounded-[20px] border border-b-[3px] py-3.5 px-2 flex flex-col items-center gap-1.5 cursor-pointer active:scale-[0.97] transition-transform ${
                      isDark
                        ? 'bg-[#161B24] border-white/[0.08] border-b-black/60'
                        : 'bg-white border-slate-200/80 border-b-slate-300/80 shadow-2xs'
                    }`}
                  >
                    <TrainFront className="w-5 h-5 text-[#0C831F]" />
                    <span className="text-[12px] font-extrabold">Live status</span>
                  </button>

                  <button
                    onClick={() => {
                      onClose();
                      onOpenContact();
                    }}
                    className={`rounded-[20px] border border-b-[3px] py-3.5 px-2 flex flex-col items-center gap-1.5 cursor-pointer active:scale-[0.97] transition-transform ${
                      isDark
                        ? 'bg-[#161B24] border-white/[0.08] border-b-black/60'
                        : 'bg-white border-slate-200/80 border-b-slate-300/80 shadow-2xs'
                    }`}
                  >
                    <div className="relative">
                      <Headphones className="w-5 h-5 text-[#0C831F]" />
                      <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-[#25D366]" />
                    </div>
                    <span className="text-[12px] font-extrabold">Help desk</span>
                  </button>
                </div>

                {/* APP APPEARANCE (White / Dark Mode Toggle) */}
                <div>
                  <p className="text-[11px] font-black uppercase tracking-wider text-slate-400 px-1 mb-2">
                    App appearance &amp; alerts
                  </p>
                  <div
                    className={`rounded-[22px] border divide-y overflow-hidden ${
                      isDark
                        ? 'bg-[#161B24] border-white/[0.08] divide-white/[0.06]'
                        : 'bg-white border-slate-200/80 divide-slate-100 shadow-2xs'
                    }`}
                  >
                    {allowThemeToggle && (
                      <div className="px-4 py-3.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center ${
                              isDark ? 'bg-white/10' : 'bg-slate-100'
                            }`}
                          >
                            {isDark ? (
                              <Moon className="w-4 h-4 text-amber-400" />
                            ) : (
                              <Sun className="w-4 h-4 text-amber-500" />
                            )}
                          </div>
                          <div>
                            <p className="text-[13.5px] font-extrabold">App Theme</p>
                            <p className="text-[11px] text-slate-400">
                              Switch White or Dark mode
                            </p>
                          </div>
                        </div>
                        <div
                          className={`flex p-1 rounded-xl border ${
                            isDark ? 'bg-[#0C0F14] border-white/10' : 'bg-slate-100 border-slate-200'
                          }`}
                        >
                          <button
                            onClick={() => onToggleTheme('light')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer transition-colors ${
                              !isDark ? 'bg-white text-[#0C831F] shadow-2xs' : 'text-slate-400'
                            }`}
                          >
                            White
                          </button>
                          <button
                            onClick={() => onToggleTheme('dark')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer transition-colors ${
                              isDark ? 'bg-[#0C831F] text-white shadow-2xs' : 'text-slate-500'
                            }`}
                          >
                            Dark
                          </button>
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={toggleAlerts}
                      className="w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            orderAlerts ? 'bg-emerald-500/15' : isDark ? 'bg-white/10' : 'bg-slate-100'
                          }`}
                        >
                          <Bell className={`w-4 h-4 ${orderAlerts ? 'text-[#0C831F]' : 'text-slate-400'}`} />
                        </div>
                        <div>
                          <p className="text-[13.5px] font-extrabold">ANVT Arrival Alerts</p>
                          <p className="text-[11px] text-slate-400">
                            {orderAlerts ? 'Active • Kitchen prep & runner updates' : 'Paused • Tap to enable seat alerts'}
                          </p>
                        </div>
                      </div>
                      <div
                        className={`w-10 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                          orderAlerts ? 'bg-[#0C831F] justify-end' : 'bg-slate-400 justify-start'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                      </div>
                    </button>
                  </div>
                </div>

                {/* YOUR INFORMATION */}
                <div>
                  <p className="text-[11px] font-black uppercase tracking-wider text-slate-400 px-1 mb-2">
                    Your information
                  </p>
                  <div
                    className={`rounded-[22px] border divide-y overflow-hidden ${
                      isDark
                        ? 'bg-[#161B24] border-white/[0.08] divide-white/[0.06]'
                        : 'bg-white border-slate-200/80 divide-slate-100 shadow-2xs'
                    }`}
                  >
                    <button
                      onClick={() => setSubView('orders')}
                      className="w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            isDark ? 'bg-white/10' : 'bg-slate-100'
                          }`}
                        >
                          <ReceiptText className="w-4 h-4 text-slate-500" />
                        </div>
                        <div>
                          <p className="text-[13.5px] font-extrabold">Your orders</p>
                          <p className="text-[11px] text-slate-400">
                            {ordersCount > 0 ? `${ordersCount} order(s)` : 'View train deliveries'}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </button>

                    <button
                      onClick={() => {
                        onClose();
                        onSwitchTrain();
                      }}
                      className="w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            isDark ? 'bg-white/10' : 'bg-slate-100'
                          }`}
                        >
                          <Ticket className="w-4 h-4 text-slate-500" />
                        </div>
                        <span className="text-[13.5px] font-extrabold">
                          Check another PNR or Train
                        </span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </button>
                  </div>
                </div>

                {/* OTHER INFORMATION */}
                <div>
                  <p className="text-[11px] font-black uppercase tracking-wider text-slate-400 px-1 mb-2">
                    Other information
                  </p>
                  <div
                    className={`rounded-[22px] border divide-y overflow-hidden ${
                      isDark
                        ? 'bg-[#161B24] border-white/[0.08] divide-white/[0.06]'
                        : 'bg-white border-slate-200/80 divide-slate-100 shadow-2xs'
                    }`}
                  >
                    <button
                      onClick={() => {
                        onClose();
                        onOpenContact();
                      }}
                      className="w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            isDark ? 'bg-white/10' : 'bg-slate-100'
                          }`}
                        >
                          <Headphones className="w-4 h-4 text-slate-500" />
                        </div>
                        <span className="text-[13.5px] font-extrabold">Contact RailQuick</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </button>

                    <button
                      type="button"
                      onClick={() => openInstagramDirect(publicConfig.instagram_url)}
                      className="w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            isDark ? 'bg-white/10' : 'bg-slate-100'
                          }`}
                        >
                          <Instagram className="w-4 h-4 text-slate-500" />
                        </div>
                        <span className="text-[13.5px] font-extrabold">Get updates on Instagram</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setLegalMode('privacy')}
                      className="w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            isDark ? 'bg-white/10' : 'bg-slate-100'
                          }`}
                        >
                          <FileText className="w-4 h-4 text-slate-500" />
                        </div>
                        <span className="text-[13.5px] font-extrabold">Privacy Policy</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setLegalMode('terms')}
                      className="w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            isDark ? 'bg-white/10' : 'bg-slate-100'
                          }`}
                        >
                          <ReceiptText className="w-4 h-4 text-slate-500" />
                        </div>
                        <span className="text-[13.5px] font-extrabold">Terms &amp; Conditions</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </button>
                  </div>
                </div>
              </div>
              )}
            </div>

            <div className="p-3.5 pb-8 space-y-3">
              {subView === 'main' && (
                <button
                  onClick={() => setConfirmLogout(true)}
                  className={`w-full rounded-[20px] border px-4 py-3.5 flex items-center justify-between text-left cursor-pointer ${
                    isDark
                      ? 'bg-[#161B24] border-white/[0.08] hover:bg-red-500/10'
                      : 'bg-white border-slate-200/80 hover:bg-red-50/60 shadow-2xs'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-red-500/10 flex items-center justify-center">
                      <LogOut className="w-4 h-4 text-red-500" />
                    </div>
                    <span className="text-[14px] font-extrabold text-red-500">Log out</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              )}
              <p className="text-center text-[11px] font-bold text-slate-400">
                RailQuick • Version 1.0
              </p>
            </div>

            <LegalPolicySheet mode={legalMode} onClose={() => setLegalMode(null)} />

            {/* Confirm Log Out Dialog */}
            <AnimatePresence>
              {confirmLogout && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-5"
                  onClick={() => setConfirmLogout(false)}
                >
                  <motion.div
                    initial={{ scale: 0.92, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.92, opacity: 0 }}
                    onClick={(e) => e.stopPropagation()}
                    className={`w-full max-w-[330px] rounded-[26px] border p-5 shadow-2xl ${
                      isDark
                        ? 'bg-[#161B24] border-white/10 text-white'
                        : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-2xl bg-red-500/12 text-red-500 flex items-center justify-center mb-3">
                      <LogOut className="w-5 h-5" />
                    </div>
                    <h3 className="text-[16.5px] font-black tracking-tight">
                      Are you sure you want to log out?
                    </h3>
                    <p className="text-xs font-medium text-slate-400 mt-1.5 leading-relaxed">
                      Your saved mobile number and journey history stay safe in your Google account.
                    </p>
                    <div className="mt-5 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setConfirmLogout(false)}
                        className={`h-10 rounded-xl border font-extrabold text-xs cursor-pointer ${
                          isDark
                            ? 'bg-white/5 border-white/10 text-slate-200'
                            : 'bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmLogout(false);
                          onClose();
                          onSignOut();
                        }}
                        className="h-10 rounded-xl bg-red-600 hover:bg-red-700 border-b-[3px] border-red-900 text-white font-black text-xs cursor-pointer"
                      >
                        Yes, Log out
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
