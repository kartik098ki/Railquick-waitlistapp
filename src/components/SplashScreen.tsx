import React from 'react';
import { motion } from 'framer-motion';

export const SplashScreen: React.FC = () => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-dvh w-full bg-[#FFFFFF] flex flex-col items-center justify-center px-8 relative overflow-hidden select-none"
    >
      <div className="relative z-10 flex flex-col items-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="flex items-center justify-center"
        >
          <img
            src="/assets/railquick-logo.png?v=hd"
            alt="RailQuick"
            className="w-[220px] max-w-[62vw] h-auto object-contain select-none [image-rendering:high-quality]"
          />
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.38, duration: 0.5, ease: 'easeOut' }}
          className="mt-3 text-[13.5px] font-extrabold tracking-[-0.01em] text-slate-600 text-center"
        >
          India&apos;s Train Delivery App
        </motion.p>
      </div>
    </motion.div>
  );
};
