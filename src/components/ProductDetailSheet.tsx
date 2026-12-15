import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Minus, Clock, ShieldCheck, Check, Info, UtensilsCrossed } from 'lucide-react';
import type { AppTheme, ProductItem } from '../types';

interface ProductDetailSheetProps {
  product: ProductItem | null;
  quantity: number;
  savedPreferences?: string[];
  savedNote?: string;
  isCafe?: boolean;
  theme?: AppTheme;
  storeOpen?: boolean;
  isOrderingClosed?: boolean;
  onClose: () => void;
  onAdd: (product: ProductItem, preferences?: string[], note?: string) => void;
  onRemove: (productId: string) => void;
  onUpdatePreferences?: (productId: string, preferences: string[], note: string) => void;
}

function getCafePreferenceOptions(product: ProductItem): string[] {
  const cat = (product.category_id || '').toLowerCase();
  const n = (product.name || '').toLowerCase();
  if (cat.includes('chai') || cat.includes('coffee') || n.includes('chai') || n.includes('coffee') || n.includes('shake')) {
    return n.includes('cold') || n.includes('shake')
      ? ['Less Sugar', 'Less Ice', 'Strong Brew', 'Extra Chilled']
      : ['Less Sugar', 'Extra Ginger', 'Piping Hot', 'No Sugar'];
  }
  if (cat.includes('dessert') || n.includes('brownie') || n.includes('gulab')) {
    return ['Warm Up', 'Extra Syrup', 'No Spoon Needed'];
  }
  return ['Extra Green Chutney', 'Crispy / Less Oil', 'Mild Spice', 'No Onion / Garlic'];
}

function getCategoryAssurance(product: ProductItem): {
  storage: string;
  handling: string;
  originNote: string;
} {
  if (product.mode === 'cafe') {
    return {
      storage: 'Prepared hot on order',
      handling: 'Tamper-sealed kraft box',
      originNote: 'ANVT Fresh Kitchen',
    };
  }
  const cat = (product.category_id || '').toLowerCase();
  if (cat.includes('med') || cat.includes('pharma') || cat.includes('health')) {
    return {
      storage: 'Cool dry store batch',
      handling: 'Sealed OTC strip',
      originNote: 'Licensed pharmacy stock',
    };
  }
  if (cat.includes('elec') || cat.includes('tech') || cat.includes('cable')) {
    return {
      storage: 'Factory sealed unit',
      handling: 'QC tested before dispatch',
      originNote: 'Original brand warranty',
    };
  }
  if (cat.includes('water') || cat.includes('drink') || cat.includes('bev')) {
    return {
      storage: 'Chilled station storage',
      handling: 'Cap-seal inspected',
      originNote: 'Genuine MRP batch',
    };
  }
  return {
    storage: 'Hygienic sealed pack',
    handling: 'Coach tamper-seal bag',
    originNote: 'Genuine MRP stock',
  };
}

export const ProductDetailSheet: React.FC<ProductDetailSheetProps> = ({
  product,
  quantity,
  savedPreferences,
  savedNote,
  isCafe = false,
  theme = 'dark',
  storeOpen = true,
  isOrderingClosed = false,
  onClose,
  onAdd,
  onRemove,
  onUpdatePreferences,
}) => {
  const [selectedPrefs, setSelectedPrefs] = useState<string[]>([]);
  const [noteInput, setNoteInput] = useState('');

  useEffect(() => {
    setSelectedPrefs(savedPreferences || []);
    setNoteInput(savedNote || '');
  }, [product?.id, savedPreferences, savedNote]);

  if (!product) return null;

  const isLight = isCafe || theme === 'light';
  const hasDiscount = product.mrp > product.price;
  const pctOff = hasDiscount
    ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
    : 0;
  const specs = getCategoryAssurance(product);
  const prefChoices = isCafe ? getCafePreferenceOptions(product) : [];

  const togglePref = (pref: string) => {
    const next = selectedPrefs.includes(pref)
      ? selectedPrefs.filter((p) => p !== pref)
      : [...selectedPrefs, pref];
    setSelectedPrefs(next);
    if (quantity > 0 && onUpdatePreferences) {
      onUpdatePreferences(product.id, next, noteInput);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end justify-center"
        onClick={onClose}
      >
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-[430px] rounded-t-[30px] overflow-hidden max-h-[88dvh] flex flex-col ${
            isLight
              ? 'bg-[#F8FAF9] text-slate-900 border-t border-slate-200'
              : 'bg-[#12161E] text-white border-t border-white/10'
          }`}
        >
          {/* Product Visual Area */}
          <div
            className={`relative h-[210px] flex items-center justify-center p-6 ${
              isLight ? 'bg-white' : 'bg-[#171C26]'
            }`}
          >
            <button
              onClick={onClose}
              className={`absolute top-4 right-4 z-10 w-9 h-9 rounded-full flex items-center justify-center cursor-pointer ${
                isLight
                  ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  : 'bg-black/40 text-white hover:bg-black/60'
              }`}
            >
              <X className="w-4 h-4" />
            </button>

            <img
              src={product.image_url}
              alt={product.name}
              className={
                isCafe
                  ? 'w-44 h-44 rounded-3xl object-cover shadow-md'
                  : 'max-h-[168px] w-auto object-contain drop-shadow-[0_14px_26px_rgba(0,0,0,0.4)]'
              }
            />

            {pctOff > 0 && (
              <span className="absolute top-4 left-4 bg-[#0C831F] text-white text-[11px] font-black px-2.5 py-1 rounded-full shadow-xs">
                {pctOff}% OFF
              </span>
            )}
          </div>

          {/* Product Details Body (Ratings Removed cleanly!) */}
          <div className="p-5 overflow-y-auto space-y-3.5">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                {(product.is_veg ?? true) && (
                  <span className="w-3.5 h-3.5 rounded-[4px] border-[1.5px] border-[#0C831F] flex items-center justify-center bg-white shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0C831F]" />
                  </span>
                )}
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0C831F]">
                  {product.brand}
                </span>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                    isLight ? 'bg-slate-100 text-slate-600' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {product.unit}
                </span>
              </div>

              <h2 className="mt-1.5 text-[19.5px] font-extrabold leading-snug">{product.name}</h2>

              <div className="mt-1.5 flex items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1 text-[#0C831F] font-bold">
                  <Clock className="w-3.5 h-3.5" />
                  {product.delivery_eta}
                </span>
              </div>
            </div>

            {/* Cafe Kitchen Preferences & Custom Note */}
            {isCafe && (
              <div className="rounded-2xl p-3.5 border border-emerald-200/80 bg-white space-y-2.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11.5px] font-black text-slate-900">
                    <UtensilsCrossed className="w-3.5 h-3.5 text-[#0C831F]" />
                    <span>Preparation Preferences</span>
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">Optional</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {prefChoices.map((pref) => {
                    const active = selectedPrefs.includes(pref);
                    return (
                      <button
                        key={pref}
                        type="button"
                        onClick={() => togglePref(pref)}
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border cursor-pointer transition-all ${
                          active
                            ? 'bg-[#0C831F] border-[#075813] text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-emerald-300'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {pref}
                      </button>
                    );
                  })}
                </div>
                <input
                  value={noteInput}
                  onChange={(e) => {
                    const v = e.target.value;
                    setNoteInput(v);
                    if (quantity > 0 && onUpdatePreferences) {
                      onUpdatePreferences(product.id, selectedPrefs, v);
                    }
                  }}
                  placeholder="Add kitchen note (e.g., pack wooden spoon)..."
                  className="w-full h-9 rounded-xl bg-slate-50 border border-slate-200 px-3 text-xs font-semibold text-slate-900 focus:outline-none focus:bg-white focus:border-[#0C831F]"
                />
              </div>
            )}

            {/* Honest Product Details & Specs */}
            <div
              className={`rounded-2xl p-3.5 border space-y-3 ${
                isLight ? 'bg-white border-slate-200/80' : 'bg-[#181D27] border-white/[0.06]'
              }`}
            >
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">
                  Product Overview
                </p>
                <p
                  className={`text-[12.5px] leading-relaxed ${
                    isLight ? 'text-slate-600' : 'text-slate-300'
                  }`}
                >
                  {product.description}
                </p>
              </div>

              <div
                className={`pt-2.5 border-t grid grid-cols-2 gap-2.5 text-[11.5px] ${
                  isLight ? 'border-slate-100' : 'border-white/[0.07]'
                }`}
              >
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">Brand</p>
                  <p className="font-extrabold mt-0.5">{product.brand}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">Net Pack</p>
                  <p className="font-extrabold mt-0.5">{product.unit}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">Handling</p>
                  <p className="font-semibold mt-0.5">{specs.handling}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">Storage</p>
                  <p className="font-semibold mt-0.5">{specs.storage}</p>
                </div>
              </div>

              <div
                className={`pt-2.5 border-t flex items-center justify-between gap-2 text-[11px] font-semibold ${
                  isLight ? 'border-slate-100 text-slate-600' : 'border-white/[0.07] text-slate-300'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#0C831F]" />
                  <span>{specs.originNote}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0C831F]" />
                  <span>Seat handover</span>
                </span>
              </div>
            </div>

            {(!storeOpen || isOrderingClosed) && (
              <div
                className={`rounded-xl px-3 py-2 flex items-center gap-2 text-[11.5px] font-semibold border ${
                  isLight
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-white/[0.06] border-white/10 text-slate-300'
                }`}
              >
                <Info className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>
                  {!storeOpen
                    ? 'Due to excess demand, checkout is currently unavailable — you can save this to cart.'
                    : 'Ordering pauses 15 mins prior to ANVT arrival.'}
                </span>
              </div>
            )}
          </div>

          {/* Bottom Price + Add CTA */}
          <div
            className={`p-4 border-t flex items-center justify-between gap-4 ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#12161E] border-white/[0.08]'
            }`}
          >
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-[20px] font-black">₹{product.price}</span>
                {hasDiscount && (
                  <span className="text-xs text-slate-400 line-through font-semibold">
                    ₹{product.mrp}
                  </span>
                )}
              </div>
              <p className="text-[11px] font-semibold text-slate-400">Inclusive of all taxes</p>
            </div>

            {!product.in_stock ? (
              <div className="flex-1 max-w-[180px] h-12 rounded-2xl bg-slate-200 text-slate-500 font-black text-xs flex items-center justify-center">
                Out of Stock
              </div>
            ) : quantity === 0 ? (
              <motion.button
                whileTap={{ scale: 0.96, y: 1 }}
                onClick={() => onAdd(product, selectedPrefs, noteInput)}
                className="flex-1 max-w-[200px] h-12 rounded-2xl bg-[#0C831F] hover:bg-[#0A6F1A] border border-[#075813] border-b-[4px] border-b-[#04340B] text-white font-black text-sm shadow-md cursor-pointer"
              >
                Add to Cart
              </motion.button>
            ) : (
              <div className="flex items-center bg-[#0C831F] border border-[#075813] border-b-[4px] border-b-[#04340B] text-white rounded-2xl h-12 px-2 shadow-md">
                <button
                  onClick={() => onRemove(product.id)}
                  className="px-3 py-2 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-3 text-base font-black">{quantity}</span>
                <button
                  onClick={() => onAdd(product, selectedPrefs, noteInput)}
                  className="px-3 py-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
