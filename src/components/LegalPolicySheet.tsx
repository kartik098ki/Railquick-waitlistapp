import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShieldCheck, FileText, ExternalLink, Lock, Database, TrainFront } from 'lucide-react';
import { openExternalDirect } from '../lib/supabase';
import { useBackHandler } from '../lib/backHandler';

interface LegalPolicySheetProps {
  mode: 'privacy' | 'terms' | null;
  onClose: () => void;
}

export const LegalPolicySheet: React.FC<LegalPolicySheetProps> = ({ mode, onClose }) => {
  useBackHandler(
    Boolean(mode),
    () => {
      onClose();
      return true;
    },
    60
  );

  const isPrivacy = mode === 'privacy';
  const liveUrl = isPrivacy ? 'https://railquick.in/privacy' : 'https://railquick.in/terms';

  return (
    <AnimatePresence>
      {mode && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-[2px] flex items-end justify-center"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 330, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[430px] max-h-[88dvh] bg-white text-slate-900 rounded-t-[28px] flex flex-col shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 pt-3 pb-3.5 border-b border-slate-100 bg-white sticky top-0 z-10">
              <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-3" />
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-[#0C831F] flex items-center justify-center shrink-0">
                    {isPrivacy ? <ShieldCheck className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[16.5px] font-black text-slate-900 leading-tight truncate">
                      {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
                    </h2>
                    <p className="text-[11px] font-semibold text-slate-400">
                      RailQuick Private Limited • railquick.in
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-[12px] text-slate-600 leading-relaxed">
              {isPrivacy ? (
                <>
                  <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/80 p-3.5 flex items-start gap-2.5">
                    <Lock className="w-4 h-4 text-[#0C831F] shrink-0 mt-0.5" />
                    <p className="text-[11.5px] font-semibold text-emerald-950">
                      RailQuick does not sell, rent, or broker personal information or PNR details to advertisers or third parties. Updated December 2026.
                    </p>
                  </div>

                  <section className="space-y-1.5">
                    <h3 className="text-[13px] font-black text-slate-900">1. Information We Collect</h3>
                    <p>
                      When you use RailQuick across web or mobile app, we collect only details needed for train lookups and seat delivery: Full Name, Mobile Number, Email Address, PNR Number, Train Number, Coach &amp; Seat details, Boarding/Destination Stations, Order details, and technical device logs for security.
                    </p>
                  </section>

                  <section className="space-y-1.5">
                    <h3 className="text-[13px] font-black text-slate-900 flex items-center gap-1.5">
                      <TrainFront className="w-3.5 h-3.5 text-[#0C831F]" />
                      <span>2. PNR, Train Info &amp; Third-Party Provider (RailKit)</span>
                    </h3>
                    <p>
                      RailQuick uses <strong>RailKit (railkit.in)</strong> as a third-party railway data API for PNR status checks, train running telemetry, and train searches. RailQuick is not affiliated with or endorsed by Indian Railways or IRCTC. PNR data is used strictly to fulfill your requested lookup or order delivery and minimized once completed.
                    </p>
                  </section>

                  <section className="space-y-1.5">
                    <h3 className="text-[13px] font-black text-slate-900 flex items-center gap-1.5">
                      <Database className="w-3.5 h-3.5 text-[#0C831F]" />
                      <span>3. How We Use Information &amp; Payments</span>
                    </h3>
                    <p>
                      Data is used solely to show train status, dispatch essentials/cafe deliveries to your coach seat, manage support queries, prevent abuse, and improve platform reliability. Any online UPI payments run via authorized payment partners; RailQuick never stores your UPI PIN or card CVV.
                    </p>
                  </section>

                  <section className="space-y-1.5">
                    <h3 className="text-[13px] font-black text-slate-900">4. Security, Retention &amp; Rights</h3>
                    <p>
                      Sessions and order records are secured via encrypted TLS and Supabase Row-Level Security. For account deletion, privacy questions, or data access requests, write to{' '}
                      <span className="font-bold text-[#0C831F]">support@railquick.in</span>.
                    </p>
                  </section>
                </>
              ) : (
                <>
                  <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5">
                    <p className="text-[11.5px] font-semibold text-slate-700">
                      By accessing RailQuick Private Limited (&ldquo;RailQuick&rdquo;), you agree to these Terms governing train tracking, PNR lookups, and on-seat delivery services. Last Updated: 11 October 2026.
                    </p>
                  </div>

                  <section className="space-y-1.5">
                    <h3 className="text-[13px] font-black text-slate-900">1. Eligibility &amp; Acceptable Use</h3>
                    <p>
                      You agree to provide accurate journey details and not misuse another passenger&apos;s PNR, attempt unauthorized API/system scraping, bypass security controls, or submit fraudulent orders.
                    </p>
                  </section>

                  <section className="space-y-1.5">
                    <h3 className="text-[13px] font-black text-slate-900">2. PNR Status &amp; Third-Party Data</h3>
                    <p>
                      Train schedules, running delays, coach positions, and PNR telemetry rely on RailKit (railkit.in) and external railway sources. Timings may lag upstream updates — always verify critical travel decisions via official Indian Railways channels.
                    </p>
                  </section>

                  <section className="space-y-1.5">
                    <h3 className="text-[13px] font-black text-slate-900">3. Pilot Services, Orders &amp; Liability</h3>
                    <p>
                      RailQuick operates commercial pilot operations at participating stations (currently Anand Vihar Terminal - ANVT). On-train deliveries depend on actual halt windows, platform changes, and train delays. Governing Law: Laws of India (New Delhi jurisdiction).
                    </p>
                  </section>
                </>
              )}
            </div>

            {/* Footer Link */}
            <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => openExternalDirect(liveUrl)}
                className="inline-flex items-center gap-1.5 text-xs font-black text-[#0C831F] cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>View full policy on railquick.in</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-[#0C831F] border-b-[3px] border-[#05450E] text-white text-xs font-black cursor-pointer"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
