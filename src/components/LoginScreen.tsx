import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Browser } from '@capacitor/browser';
import { Loader2 } from 'lucide-react';
import { isCapacitorNative, signInWithGoogleOAuth } from '../lib/supabase';
import { LegalPolicySheet } from './LegalPolicySheet';

interface MarqueeCardItem {
  name: string;
  img: string;
  sizeClass: string;
  bgClass: string;
  imgScaleClass?: string;
}

const ROW_1_ITEMS: MarqueeCardItem[] = [
  {
    name: 'Bisleri 1L',
    img: '/products/bisleri-1l.png',
    sizeClass: 'w-[116px] h-[146px]',
    bgClass: 'bg-gradient-to-b from-[#DDE7EC] via-[#E8EFF2] to-[#D4E0E7]',
    imgScaleClass: 'h-[90%] w-[86%]',
  },
  {
    name: "Lay's Magic Masala",
    img: '/products/lays-magic-masala.png',
    sizeClass: 'w-[146px] h-[122px]',
    bgClass: 'bg-gradient-to-br from-[#EAE6DF] via-[#F2EFEA] to-[#DFD8CE]',
    imgScaleClass: 'h-[88%] w-[88%]',
  },
  {
    name: 'Dolo 650mg',
    img: '/products/dolo-650.png',
    sizeClass: 'w-[138px] h-[140px]',
    bgClass: 'bg-gradient-to-b from-[#DFE7EC] via-[#EDF2F5] to-[#D4DFE6]',
    imgScaleClass: 'h-[86%] w-[88%]',
  },
  {
    name: 'Kurkure Munch',
    img: '/products/kurkure-masala-munch.png',
    sizeClass: 'w-[126px] h-[144px]',
    bgClass: 'bg-gradient-to-br from-[#EFE8DF] via-[#F6F1EA] to-[#E5D9CA]',
    imgScaleClass: 'h-[90%] w-[88%]',
  },
  {
    name: 'Red Bull',
    img: '/products/red-bull.png',
    sizeClass: 'w-[112px] h-[138px]',
    bgClass: 'bg-gradient-to-b from-[#DCE3EC] via-[#E9EEF4] to-[#D0DAE7]',
    imgScaleClass: 'h-[90%] w-[84%]',
  },
  {
    name: 'Pampers Pants',
    img: '/products/pampers-diapers.png',
    sizeClass: 'w-[144px] h-[134px]',
    bgClass: 'bg-gradient-to-br from-[#E2ECE9] via-[#EEF5F2] to-[#D4E4DF]',
    imgScaleClass: 'h-[88%] w-[88%]',
  },
];

const ROW_2_ITEMS: MarqueeCardItem[] = [
  {
    name: 'Saridon Strip',
    img: '/products/saridon.png',
    sizeClass: 'w-[114px] h-[138px]',
    bgClass: 'bg-gradient-to-br from-[#EBE5DE] via-[#F4F0EB] to-[#DFD6CB]',
    imgScaleClass: 'h-[88%] w-[86%]',
  },
  {
    name: 'Maggi Cuppa',
    img: '/products/maggi-cuppa.png',
    sizeClass: 'w-[142px] h-[156px]',
    bgClass: 'bg-gradient-to-b from-[#E5E9EC] via-[#F0F3F5] to-[#D8DFE4]',
    imgScaleClass: 'h-[88%] w-[86%]',
  },
  {
    name: 'Dettol Sanitizer',
    img: '/products/dettol-sanitizer.png',
    sizeClass: 'w-[132px] h-[138px]',
    bgClass: 'bg-gradient-to-br from-[#E3ECE6] via-[#EFF5F1] to-[#D4E3DA]',
    imgScaleClass: 'h-[88%] w-[88%]',
  },
  {
    name: 'Strepsils',
    img: '/products/strepsils-orange.png',
    sizeClass: 'w-[138px] h-[148px]',
    bgClass: 'bg-gradient-to-br from-[#EFE7DD] via-[#F6F1EA] to-[#E6D9CA]',
    imgScaleClass: 'h-[86%] w-[88%]',
  },
  {
    name: 'Dairy Milk',
    img: '/products/dairy-milk.png',
    sizeClass: 'w-[118px] h-[144px]',
    bgClass: 'bg-gradient-to-b from-[#E4E1EB] via-[#EFEDF4] to-[#D7D2E3]',
    imgScaleClass: 'h-[90%] w-[86%]',
  },
  {
    name: 'boAt USB-C',
    img: '/products/boat-usbc.png',
    sizeClass: 'w-[130px] h-[136px]',
    bgClass: 'bg-gradient-to-b from-[#E3E7EC] via-[#EFF2F5] to-[#D5DCE3]',
    imgScaleClass: 'h-[88%] w-[88%]',
  },
];

const ROW_3_ITEMS: MarqueeCardItem[] = [
  {
    name: 'Electral ORS',
    img: '/products/electral-ors.png',
    sizeClass: 'w-[128px] h-[138px]',
    bgClass: 'bg-gradient-to-br from-[#E3ECE7] via-[#EFF5F2] to-[#D4E2DA]',
    imgScaleClass: 'h-[86%] w-[88%]',
  },
  {
    name: 'Haldiram Bhujia',
    img: '/products/haldiram-aloo-bhujia.png',
    sizeClass: 'w-[144px] h-[156px]',
    bgClass: 'bg-gradient-to-br from-[#ECE4DA] via-[#F4EFE8] to-[#E2D6C8]',
    imgScaleClass: 'h-[90%] w-[88%]',
  },
  {
    name: 'Paper Boat',
    img: '/products/paper-boat-aamras.png',
    sizeClass: 'w-[136px] h-[162px]',
    bgClass: 'bg-gradient-to-b from-[#EFEAE0] via-[#F7F3EC] to-[#E5DDD0]',
    imgScaleClass: 'h-[90%] w-[86%]',
  },
  {
    name: 'Disprin',
    img: '/products/disprin.png',
    sizeClass: 'w-[116px] h-[142px]',
    bgClass: 'bg-gradient-to-b from-[#DEE6EE] via-[#ECF1F6] to-[#D0DCE8]',
    imgScaleClass: 'h-[88%] w-[84%]',
  },
  {
    name: 'Colgate Kit',
    img: '/products/colgate-travel.png',
    sizeClass: 'w-[142px] h-[134px]',
    bgClass: 'bg-gradient-to-br from-[#E9EAEF] via-[#F3F4F7] to-[#DCDEE6]',
    imgScaleClass: 'h-[86%] w-[90%]',
  },
  {
    name: 'Power Bank',
    img: '/products/powerbank.png',
    sizeClass: 'w-[120px] h-[148px]',
    bgClass: 'bg-gradient-to-b from-[#E5E7EB] via-[#F1F3F5] to-[#D7DBE0]',
    imgScaleClass: 'h-[88%] w-[86%]',
  },
];

function MarqueeTile({ item }: { item: MarqueeCardItem }) {
  return (
    <div
      className={`${item.sizeClass} shrink-0 rounded-[24px] ${item.bgClass} border border-black/[0.04] shadow-[0_8px_22px_rgba(15,23,42,0.07)] flex items-center justify-center p-2.5 mx-1.5 relative overflow-hidden select-none`}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_35%_20%,rgba(255,255,255,0.65),transparent_65%)]" />
      <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 w-[66%] h-3 rounded-full bg-black/15 blur-[5px]" />
      <img
        src={item.img}
        alt={item.name}
        loading="eager"
        className={`relative z-10 ${item.imgScaleClass || 'w-[86%] h-[86%]'} object-contain drop-shadow-[0_10px_14px_rgba(15,23,42,0.18)]`}
      />
    </div>
  );
}

export const LoginScreen: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null);

  useEffect(() => {
    const onExchanging = () => {
      setLoading(true);
      setErrorMsg(null);
    };
    const onDone = () => {
      setLoading(false);
    };
    const onAuthErr = (ev: Event) => {
      const msg = (ev as CustomEvent<string>).detail;
      setLoading(false);
      if (msg) setErrorMsg(msg);
    };
    window.addEventListener('railquick:oauth-exchanging', onExchanging);
    window.addEventListener('railquick:oauth-done', onDone);
    window.addEventListener('railquick:oauth-error', onAuthErr);

    // Web safety watchdog: clear spinner if browser popup/redirect stalls
    const webWatchdog = !isCapacitorNative() && loading
      ? setTimeout(() => setLoading(false), 12000)
      : null;

    if (!isCapacitorNative()) {
      return () => {
        window.removeEventListener('railquick:oauth-exchanging', onExchanging);
        window.removeEventListener('railquick:oauth-done', onDone);
        window.removeEventListener('railquick:oauth-error', onAuthErr);
        if (webWatchdog) clearTimeout(webWatchdog);
      };
    }
    let handle: { remove: () => Promise<void> } | null = null;
    Browser.addListener('browserFinished', () => {
      // Allow callback exchange up to 1.8s to complete before clearing spinner if user cancelled
      setTimeout(() => setLoading(false), 1800);
    })
      .then((h) => {
        handle = h;
      })
      .catch(() => {});
    return () => {
      window.removeEventListener('railquick:oauth-exchanging', onExchanging);
      window.removeEventListener('railquick:oauth-done', onDone);
      window.removeEventListener('railquick:oauth-error', onAuthErr);
      if (webWatchdog) clearTimeout(webWatchdog);
      handle?.remove().catch(() => {});
    };
  }, [loading]);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setErrorMsg(null);
    const { error } = await signInWithGoogleOAuth();
    if (error) {
      setErrorMsg(
        error.message || 'Unable to start Google Sign-In. Please check Supabase Google OAuth configuration.'
      );
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.3 }}
      className="min-h-dvh w-full bg-white flex flex-col justify-between overflow-hidden relative"
    >
      {/* Top 3-Row Staggered Collage Marquee */}
      <div className="relative pt-5 pb-8 flex-1 flex flex-col justify-center gap-3.5 overflow-hidden bg-gradient-to-b from-[#F5F7F9] via-white to-white">
        <div className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-white/85 to-transparent z-10" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-white/85 to-transparent z-10" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-white/80 to-transparent z-10" />

        <div className="overflow-hidden w-full">
          <div className="animate-marquee-ltr items-end">
            {[...ROW_1_ITEMS, ...ROW_1_ITEMS].map((item, idx) => (
              <MarqueeTile key={`r1-${idx}`} item={item} />
            ))}
          </div>
        </div>

        <div className="overflow-hidden w-full">
          <div className="animate-marquee-rtl items-center">
            {[...ROW_2_ITEMS, ...ROW_2_ITEMS].map((item, idx) => (
              <MarqueeTile key={`r2-${idx}`} item={item} />
            ))}
          </div>
        </div>

        <div className="overflow-hidden w-full">
          <div className="animate-marquee-ltr-slow items-start">
            {[...ROW_3_ITEMS, ...ROW_3_ITEMS].map((item, idx) => (
              <MarqueeTile key={`r3-${idx}`} item={item} />
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Auth Sheet (NO RailQuick Logo, crisp proportions & mobile fit) */}
      <motion.div
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className="relative z-20 -mt-5 bg-white rounded-t-[30px] px-5 pt-7 pb-7 shadow-[0_-18px_46px_rgba(15,23,42,0.08)] border-t border-slate-100"
      >
        <h1 className="text-center text-[clamp(17px,4.8vw,21px)] font-black tracking-[-0.03em] text-[#0E2925] leading-[1.15] whitespace-nowrap">
          Need Emergency? RailQuick it
        </h1>
        <p className="text-center text-[12px] text-slate-500 mt-1.5 font-bold tracking-tight">
          Get 1,000+ products at your seat in minutes
        </p>

        {errorMsg && (
          <div className="mt-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700 font-medium">
            {errorMsg}
          </div>
        )}

        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handleGoogleLogin}
          disabled={loading}
          className="mt-7 w-full h-[54px] rounded-2xl bg-white border border-slate-200 shadow-[0_2px_12px_rgba(15,23,42,0.06)] hover:bg-slate-50 active:bg-slate-100 flex items-center justify-center gap-3 text-[16px] font-bold text-[#0F172A] transition-colors cursor-pointer disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin text-[#0C831F]" />
              <span>Connecting to Google...</span>
            </>
          ) : (
            <>
              <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>Continue with Google</span>
            </>
          )}
        </motion.button>

        <p className="mt-6 text-center text-[12px] text-slate-400 leading-relaxed">
          By continuing, you agree to our{' '}
          <button
            type="button"
            onClick={() => setLegalModal('terms')}
            className="underline text-slate-600 font-semibold cursor-pointer"
          >
            Terms
          </button>{' '}
          and{' '}
          <button
            type="button"
            onClick={() => setLegalModal('privacy')}
            className="underline text-slate-600 font-semibold cursor-pointer"
          >
            Privacy Policy
          </button>
          .
        </p>
      </motion.div>

      <LegalPolicySheet mode={legalModal} onClose={() => setLegalModal(null)} />
    </motion.div>
  );
};
