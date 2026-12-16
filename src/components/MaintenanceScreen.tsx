import React from 'react';
import { motion } from 'framer-motion';
import { Wrench, ArrowRight, Mail, Phone, ShieldCheck } from 'lucide-react';

export const MaintenanceScreen: React.FC = () => {
  return (
    <div className="min-h-dvh w-full bg-[#080A0E] text-white flex flex-col items-center justify-center p-5 relative overflow-hidden">
      {/* Subtle ambient glow */}
      <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[480px] h-[320px] rounded-full bg-emerald-500/10 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 right-1/4 w-[380px] h-[280px] rounded-full bg-amber-500/10 blur-[120px]" />

      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-md rounded-[28px] bg-[#11151D] border border-white/[0.09] p-7 sm:p-8 text-center shadow-2xl"
      >
        <div className="flex items-center justify-center gap-2.5 mb-6">
          <img
            src="/assets/railquick-logo.png"
            alt="RailQuick"
            className="w-9 h-9 rounded-xl object-contain"
          />
          <span className="text-lg font-extrabold tracking-tight text-white">RailQuick</span>
        </div>

        <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
          <Wrench className="w-7 h-7" />
        </div>

        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-amber-500/10 border border-amber-500/25 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          Under Maintenance
        </div>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-white">
          This portal is under maintenance
        </h1>

        <p className="mt-2.5 text-sm text-slate-400 leading-relaxed">
          We&apos;ve upgraded the RailQuick App experience and moved it directly to{' '}
          <strong className="text-white">railquick.in</strong> for faster, smoother seat delivery.
        </p>

        <a
          href="https://railquick.in/app"
          className="mt-6 w-full h-12 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] transition-all text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
        >
          <span>Continue on railquick.in</span>
          <ArrowRight className="w-4 h-4" />
        </a>

        <div className="mt-6 pt-5 border-t border-white/[0.07] space-y-2.5 text-xs text-slate-400">
          <div className="flex items-center justify-center gap-2 text-emerald-400/90 font-medium">
            <ShieldCheck className="w-4 h-4" />
            <span>Your orders &amp; account data remain safe</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
            <a
              href="mailto:support@railquick.in"
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>support@railquick.in</span>
            </a>
            <a
              href="tel:+918882779769"
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>+91 8882779769</span>
            </a>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
