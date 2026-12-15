import React from 'react';
import { motion } from 'framer-motion';
import { ChefHat, Wrench, Sparkles, ShieldCheck, Flame, ArrowRight } from 'lucide-react';

interface CafeClosedCardProps {
  variant?: 'cafe' | 'arrivals';
  actionLabel: string;
  onAction: () => void;
  className?: string;
}

const MAINTENANCE_STEPS = [
  { icon: Sparkles, label: 'Deep cleaning & sanitising' },
  { icon: Wrench, label: 'Equipment servicing' },
  { icon: ShieldCheck, label: 'Hygiene & safety audit' },
];

/**
 * Shown wherever RailQuick Cafe food is locked (cafe home, cafe categories, New Arrivals).
 * Intentionally shows NO timings — only the maintenance status.
 */
export const CafeClosedCard: React.FC<CafeClosedCardProps> = ({
  variant = 'cafe',
  actionLabel,
  onAction,
  className = '',
}) => {
  const isArrivals = variant === 'arrivals';
  return (
    <div className={`w-full max-w-[340px] mx-auto ${className}`}>
      <div className="relative overflow-hidden rounded-[28px] border border-amber-200/80 bg-white shadow-[0_18px_44px_rgba(120,53,15,0.12)]">
        {/* Warm header with kitchen illustration */}
        <div
          className="relative h-[132px] flex items-center justify-center overflow-hidden"
          style={{
            background:
              'radial-gradient(120% 120% at 50% 0%, #FFF3C4 0%, #FDE08A 42%, #F6BC3C 100%)',
          }}
        >
          <div
            aria-hidden
            className="absolute inset-0 opacity-[0.18]"
            style={{
              backgroundImage:
                'repeating-linear-gradient(135deg, #92400E 0px, #92400E 1.5px, transparent 1.5px, transparent 14px)',
            }}
          />
          <div className="absolute -left-6 -bottom-8 w-28 h-28 rounded-full bg-white/30 blur-xl" />
          <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-orange-300/40 blur-2xl" />

          <motion.div
            initial={{ scale: 0.86, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            className="relative"
          >
            <div className="w-[74px] h-[74px] rounded-[22px] bg-[#1F2937] border border-white/20 shadow-[0_12px_24px_rgba(31,41,55,0.35)] flex items-center justify-center">
              <ChefHat className="w-9 h-9 text-[#FDE68A]" strokeWidth={1.8} />
            </div>
            <motion.div
              animate={{ rotate: [0, -16, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -right-3.5 -bottom-3.5 w-9 h-9 rounded-full bg-[#F97316] border-[3px] border-white shadow-md flex items-center justify-center origin-bottom-left"
            >
              <Wrench className="w-4 h-4 text-white" strokeWidth={2.4} />
            </motion.div>
          </motion.div>
        </div>

        <div className="px-5 pt-4 pb-5 text-center">
          <span className="inline-flex items-center gap-1.5 text-[9.5px] font-black uppercase tracking-[0.14em] px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
            <span className="relative flex w-1.5 h-1.5">
              <span className="absolute inline-flex w-full h-full rounded-full bg-amber-500 opacity-70 animate-ping" />
              <span className="relative inline-flex w-1.5 h-1.5 rounded-full bg-amber-600" />
            </span>
            Scheduled Kitchen Maintenance
          </span>

          <h2 className="mt-3 text-[18px] font-black text-slate-900 leading-snug tracking-tight">
            {isArrivals ? 'New arrivals are on hold' : 'RailQuick Cafe is currently closed for maintenance'}
          </h2>
          <p className="mt-1.5 text-[12px] font-medium text-slate-500 leading-relaxed">
            {isArrivals
              ? 'Our ANVT kitchen is under maintenance, so fresh dishes can’t be ordered right now.'
              : 'Our ANVT kitchen team is servicing equipment and giving everything a fresh hygiene check.'}
          </p>

          <ul className="mt-4 space-y-1.5 text-left">
            {MAINTENANCE_STEPS.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="flex items-center gap-2.5 rounded-xl bg-slate-50 border border-slate-100 px-3 py-2"
              >
                <span className="w-6 h-6 rounded-lg bg-white border border-slate-200 text-amber-600 flex items-center justify-center shrink-0">
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <span className="text-[11.5px] font-bold text-slate-700">{label}</span>
              </li>
            ))}
          </ul>

          <p className="mt-3.5 flex items-center justify-center gap-1.5 text-[11px] font-bold text-slate-400">
            <Flame className="w-3.5 h-3.5 text-orange-400" />
            Hot food returns as soon as the kitchen reopens
          </p>

          <motion.button
            whileTap={{ scale: 0.97, y: 2 }}
            type="button"
            onClick={onAction}
            className="mt-4 w-full h-11 rounded-[14px] bg-[#0C831F] border-[1.5px] border-[#075813] border-b-[4.5px] border-b-[#04390B] active:border-b-[2px] text-white text-[13px] font-black cursor-pointer shadow-[0_8px_18px_rgba(12,131,31,0.25)] flex items-center justify-center gap-1.5"
          >
            <span>{actionLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </motion.button>
        </div>
      </div>
    </div>
  );
};
