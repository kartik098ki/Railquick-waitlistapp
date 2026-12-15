import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Mail,
  Phone,
  CheckCircle2,
  Instagram,
  ChevronDown,
  HelpCircle,
  MessageCircle,
  TrainFront,
  Send,
  RotateCcw,
  Clock,
  ExternalLink,
} from 'lucide-react';
import type { PublicConfig, UserProfile } from '../types';
import { openInstagramDirect, openWhatsAppDirect } from '../lib/supabase';

interface ContactScreenProps {
  user: UserProfile;
  publicConfig: PublicConfig;
  defaultPnr?: string;
  defaultTrainNumber?: string;
  onBack: () => void;
}

const HELP_OPTIONS = [
  { id: 'order', label: 'Seat Delivery Help' },
  { id: 'delay', label: 'Train Delayed' },
  { id: 'route', label: 'Request My Train' },
  { id: 'pnr', label: 'PNR / Live Issue' },
  { id: 'refund', label: 'Payment & Refund' },
  { id: 'group', label: 'Bulk / Family Order' },
];

const FAQS = [
  {
    q: 'How does RailQuick work?',
    a: 'Open the app, pick travel essentials, OTC medicines, or city special items, enter your train number and berth details, and our runner delivers straight to your seat during your halt.',
  },
  {
    q: 'Which stations are currently serviced?',
    a: 'Service is live at Anand Vihar Terminal (ANVT) in New Delhi, with more major Indian Railways junctions launching next.',
  },
  {
    q: 'What payment methods are accepted?',
    a: 'We accept UPI and Cash on Delivery (COD) right at your berth.',
  },
  {
    q: 'What items can I order on the train?',
    a: 'Sealed drinking water, snacks, OTC emergency medicines, smartphone chargers, power banks, travel comfort kits, and city specials.',
  },
  {
    q: 'What happens if my train is delayed?',
    a: 'Your order syncs with live train running status in real time so our runner meets your exact coach whenever your train arrives.',
  },
];

export const ContactScreen: React.FC<ContactScreenProps> = ({
  user,
  publicConfig,
  defaultPnr,
  defaultTrainNumber,
  onBack,
}) => {
  const [fullName, setFullName] = useState(user.fullName || '');
  const [selectedIssue, setSelectedIssue] = useState<string>(HELP_OPTIONS[0].label);
  const [trainRef, setTrainRef] = useState(defaultTrainNumber || '');
  const [pnrNumber, setPnrNumber] = useState(defaultPnr || '');
  const [details, setDetails] = useState('');
  const [sentOnWa, setSentOnWa] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const supportPhoneDigits = publicConfig.support_phone.replace(/\D/g, '') || '918882779769';

  const handleSendWhatsAppSupport = () => {
    const cleanName = fullName.trim() || 'RailQuick Passenger';
    const lines = [
      `Hi RailQuick Support,`,
      `*Name:* ${cleanName}`,
      `*Topic:* ${selectedIssue}`,
      trainRef.trim() ? `*Train No.:* ${trainRef.trim()}` : null,
      pnrNumber.trim() ? `*PNR:* ${pnrNumber.trim()}` : null,
      details.trim() ? `*Note:* ${details.trim()}` : null,
    ].filter(Boolean);

    openWhatsAppDirect(supportPhoneDigits, lines.join('\n'));
    setSentOnWa(true);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 14 }}
      transition={{ duration: 0.24 }}
      className="min-h-dvh w-full bg-[#F5F7F9] text-slate-900 flex flex-col pb-12"
    >
      {/* Clean Sticky Header */}
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200/70 px-4 py-3.5 flex items-center gap-3">
        <button
          onClick={onBack}
          className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer shrink-0 active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-4 h-4 text-slate-800" />
        </button>
        <div className="min-w-0">
          <h1 className="text-[16px] font-black tracking-tight text-slate-900 truncate">
            Help &amp; Support
          </h1>
          <p className="text-[11px] font-semibold text-slate-500 truncate">
            Anand Vihar (ANVT) Passenger Support
          </p>
        </div>
      </div>

      {/* Priority Direct Actions Card */}
      <div className="mx-3.5 mt-4 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_6px_22px_rgba(15,23,42,0.04)] p-4.5">
        <h2 className="text-[18.5px] font-black tracking-[-0.02em] text-slate-900 leading-tight">
          Need help with your order or train?
        </h2>
        <p className="mt-1 text-[11.5px] font-medium text-slate-500 leading-relaxed">
          Reach our support team on WhatsApp, call, or email for live coach delivery updates.
        </p>

        <div className="mt-3.5 grid grid-cols-3 gap-2">
          <motion.button
            whileTap={{ scale: 0.96, y: 1 }}
            type="button"
            onClick={() =>
              openWhatsAppDirect(
                supportPhoneDigits,
                `Hi RailQuick Support, my name is ${fullName.trim() || 'Passenger'}${
                  trainRef ? ` (Train ${trainRef})` : ''
                }. Need quick help.`
              )
            }
            className="rounded-2xl bg-[#0C831F] hover:bg-[#0A6E1A] border border-[#075813] border-b-[4px] border-b-[#04340B] text-white py-2.5 px-2 flex flex-col items-center justify-center gap-1 shadow-sm cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            <span className="text-[11px] font-black">WhatsApp</span>
          </motion.button>

          <a
            href={`tel:${publicConfig.support_phone.replace(/\s+/g, '')}`}
            className="rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 border-b-[4px] border-b-slate-300 text-slate-900 py-2.5 px-2 flex flex-col items-center justify-center gap-1 active:scale-95 transition-transform"
          >
            <Phone className="w-4 h-4 text-[#0C831F]" />
            <span className="text-[11px] font-black">Call Us</span>
          </a>

          <a
            href={`mailto:${publicConfig.support_email}?subject=${encodeURIComponent('RailQuick Support')}`}
            className="rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 border-b-[4px] border-b-slate-300 text-slate-900 py-2.5 px-2 flex flex-col items-center justify-center gap-1 active:scale-95 transition-transform"
          >
            <Mail className="w-4 h-4 text-slate-700" />
            <span className="text-[11px] font-black">Email Us</span>
          </a>
        </div>
      </div>

      {/* Clean Quick Query Composer (Zero "Runner Desk" / Zero sparkle star!) */}
      <div className="mx-3.5 mt-3.5 rounded-[24px] bg-white border border-slate-200/80 shadow-xs overflow-hidden">
        {sentOnWa ? (
          <div className="p-6 text-center space-y-2.5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-[#0C831F] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-[15px] font-black text-slate-900">Ready on WhatsApp</h3>
            <p className="text-xs font-medium text-slate-500 max-w-[260px] mx-auto leading-relaxed">
              Your message for <strong className="text-slate-800">{selectedIssue}</strong> is open in WhatsApp.
            </p>
            <button
              type="button"
              onClick={() => {
                setSentOnWa(false);
                setDetails('');
              }}
              className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 text-xs font-black text-slate-700 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Start another query
            </button>
          </div>
        ) : (
          <div className="p-4 space-y-3">
            <div>
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-500 mb-2">
                Select topic
              </p>
              <div className="flex flex-wrap gap-1.5">
                {HELP_OPTIONS.map((opt) => {
                  const active = selectedIssue === opt.label;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedIssue(opt.label)}
                      className={`px-3 py-1.5 rounded-xl text-[11.5px] font-extrabold border cursor-pointer transition-all active:scale-95 ${
                        active
                          ? 'bg-[#0C831F] border-[#075813] text-white shadow-2xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
                className="col-span-3 h-10 rounded-xl bg-slate-50 border border-slate-200 px-3 text-xs font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-[#0C831F]"
              />
              <div className="col-span-1 relative">
                <TrainFront className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  value={trainRef}
                  onChange={(e) => setTrainRef(e.target.value.replace(/\D/g, '').slice(0, 5))}
                  inputMode="numeric"
                  placeholder="Train No."
                  className="w-full h-10 rounded-xl bg-slate-50 border border-slate-200 pl-7 pr-2 text-xs font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-[#0C831F]"
                />
              </div>
              <input
                value={pnrNumber}
                onChange={(e) => setPnrNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                inputMode="numeric"
                placeholder="PNR (Optional)"
                className="col-span-2 h-10 rounded-xl bg-slate-50 border border-slate-200 px-3 text-xs font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-[#0C831F]"
              />
            </div>

            <textarea
              rows={2}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Write coach, berth, or item question (optional)..."
              className="w-full rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs font-semibold text-slate-900 focus:outline-none focus:bg-white focus:border-[#0C831F]"
            />

            <motion.button
              whileTap={{ scale: 0.98, y: 1 }}
              type="button"
              onClick={handleSendWhatsAppSupport}
              className="w-full h-11 rounded-2xl bg-[#0C831F] hover:bg-[#0A6E1A] border border-[#075813] border-b-[4px] border-b-[#04360B] text-white font-black text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send on WhatsApp</span>
            </motion.button>
          </div>
        )}
      </div>

      {/* Original Active Station & Passenger Trust Bento Cards (with 1,20,000+ Travellers) */}
      <div className="mx-3.5 mt-3.5 grid grid-cols-2 gap-2.5">
        <div className="rounded-[22px] bg-gradient-to-br from-emerald-50/90 via-white to-white border border-emerald-200/80 border-b-[3px] border-b-emerald-300/70 p-3.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] font-black uppercase tracking-wider text-[#0C831F]">
              Active Station
            </span>
            <span className="w-2 h-2 rounded-full bg-[#0C831F] animate-pulse" />
          </div>
          <p className="text-[13px] font-black text-slate-900 mt-1">Anand Vihar (ANVT)</p>
          <p className="text-[10px] font-bold text-slate-500 mt-0.5 flex items-center gap-1">
            <Clock className="w-2.5 h-2.5 text-slate-400" /> 06:00 AM – 11:30 PM Daily
          </p>
        </div>

        <div className="rounded-[22px] bg-gradient-to-br from-amber-50/75 via-white to-white border border-amber-200/80 border-b-[3px] border-b-amber-300/70 p-3.5 shadow-2xs">
          <span className="text-[9.5px] font-black uppercase tracking-wider text-amber-700">
            Passenger Trust
          </span>
          <p className="text-[13px] font-black text-slate-900 mt-1">1,20,000+ Travellers</p>
          <p className="text-[10px] font-bold text-slate-500 mt-0.5">
            Travel Essentials &amp; Fresh Cafe
          </p>
        </div>
      </div>

      {/* Compact FAQs Accordion */}
      <div className="mx-3.5 mt-3.5 bg-white rounded-[22px] border border-slate-200/80 shadow-xs p-3.5">
        <div className="flex items-center gap-2 mb-1.5">
          <HelpCircle className="w-4 h-4 text-[#0C831F]" />
          <h2 className="text-[13px] font-black text-slate-900">Quick Answers</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {FAQS.map((faq, idx) => (
            <div key={idx} className="py-2">
              <button
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full flex items-center justify-between gap-2 text-left text-[11.5px] font-extrabold text-slate-800 cursor-pointer"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#0C831F] shrink-0 transition-transform duration-200 ${
                    openFaq === idx ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <AnimatePresence initial={false}>
                {openFaq === idx && (
                  <motion.p
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    className="mt-1 text-[10.5px] text-slate-500 leading-snug overflow-hidden"
                  >
                    {faq.a}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>

      {/* Support Directory */}
      <div className="mx-3.5 mt-3.5 bg-white rounded-[22px] border border-slate-200/80 p-3.5 space-y-2 text-xs shadow-2xs">
        <p className="font-black text-slate-900 text-[12.5px]">Direct Channels</p>

        <a
          href={`tel:${publicConfig.support_phone.replace(/\s+/g, '')}`}
          className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-800"
        >
          <span className="flex items-center gap-2 font-bold">
            <Phone className="w-3.5 h-3.5 text-[#0C831F]" />
            <span>{publicConfig.support_phone}</span>
          </span>
          <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
        </a>

        <a
          href={`mailto:${publicConfig.support_email}`}
          className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-800"
        >
          <span className="flex items-center gap-2 font-bold">
            <Mail className="w-3.5 h-3.5 text-[#0C831F]" />
            <span>{publicConfig.support_email}</span>
          </span>
          <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
        </a>

        <div className="pt-1 flex justify-center">
          <button
            type="button"
            onClick={() => openInstagramDirect(publicConfig.instagram_url)}
            className="inline-flex items-center gap-2 py-1.5 px-4 rounded-full bg-gradient-to-r from-pink-50 to-amber-50 border border-pink-200/90 text-pink-700 font-black text-[11px] cursor-pointer active:scale-95 transition-transform"
          >
            <Instagram className="w-3.5 h-3.5" />
            <span>@railquick on Instagram</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
};
