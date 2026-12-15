import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Minus,
  Clock,
  UtensilsCrossed,
  X,
  Send,
  Loader2,
  CheckCircle2,
  ChefHat,
  Flame,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { AppTheme, CartItem, CategoryItem, ProductItem } from '../types';
import { useBackHandler } from '../lib/backHandler';

interface CafeViewProps {
  theme: AppTheme;
  categories: CategoryItem[];
  products: ProductItem[];
  cart: Record<string, CartItem>;
  vegOnly: boolean;
  hasCartItems?: boolean;
  hasLiveOrderBanner?: boolean;
  navVisible?: boolean;
  searchQuery: string;
  onAddToCart: (product: ProductItem) => void;
  onRemoveFromCart: (productId: string) => void;
  onSelectProduct: (product: ProductItem) => void;
  onSuggestProduct: (query: string) => Promise<void>;
}

const CAFE_MINDS = [
  { id: 'cafe-hot-bites', label: 'All-Day Snacks', img: '/cafe/samosa.jpg' },
  { id: 'cafe-sandwiches', label: 'Sandwich & Burger', img: '/cafe/grilled-sandwich.jpg' },
  { id: 'cafe-chai-coffee', label: 'Chai & Coffee', img: '/cafe/masala-chai.jpg' },
  { id: 'cafe-sandwiches', label: 'Meals & Paratha', img: '/cafe/aloo-paratha.jpg' },
  { id: 'cafe-desserts', label: 'Desserts & Bakery', img: '/cafe/brownie.jpg' },
  { id: 'under-79', label: 'Under ₹79', img: '/cafe/bun-maska.jpg' },
];

export const CafeView: React.FC<CafeViewProps> = ({
  theme,
  categories,
  products,
  cart,
  vegOnly,
  hasCartItems = false,
  hasLiveOrderBanner = false,
  navVisible = true,
  searchQuery,
  onAddToCart,
  onRemoveFromCart,
  onSelectProduct,
  onSuggestProduct,
}) => {
  const isDark = theme === 'dark';
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [menuJumpOpen, setMenuJumpOpen] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [suggestedQuery, setSuggestedQuery] = useState<string | null>(null);
  const [cafeSuggestion, setCafeSuggestion] = useState('');
  const [cafeSuggestSending, setCafeSuggestSending] = useState(false);
  const [cafeSuggestSaved, setCafeSuggestSaved] = useState(false);
  const [hideMenuOnFooter, setHideMenuOnFooter] = useState(false);
  const menuSectionRef = useRef<HTMLDivElement | null>(null);
  const footerRef = useRef<HTMLDivElement | null>(null);

  useBackHandler(
    menuJumpOpen,
    () => {
      setMenuJumpOpen(false);
      return true;
    },
    32
  );

  useEffect(() => {
    const el = footerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setHideMenuOnFooter(entry.isIntersecting),
      { threshold: 0.08 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const cafeCategories = useMemo(
    () => categories.filter((c) => c.mode === 'cafe'),
    [categories]
  );

  const allCafeProducts = useMemo(
    () =>
      products.filter((p) => {
        if (p.mode !== 'cafe') return false;
        if (vegOnly && p.is_veg === false) return false;
        return true;
      }),
    [products, vegOnly]
  );

  const filteredCafeProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allCafeProducts.filter((p) => {
      if (selectedFilter === 'bestseller' && !p.is_featured) return false;
      else if (selectedFilter === 'under-79' && p.price > 79) return false;
      else if (
        selectedFilter !== 'all' &&
        selectedFilter !== 'bestseller' &&
        selectedFilter !== 'under-79' &&
        p.category_id !== selectedFilter
      ) {
        return false;
      }
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
    });
  }, [allCafeProducts, selectedFilter, searchQuery]);

  const bestsellers = useMemo(
    () => allCafeProducts.filter((p) => p.is_featured).slice(0, 5),
    [allCafeProducts]
  );

  const warmCombos = useMemo(
    () =>
      allCafeProducts.filter((p) =>
        ['cafe-masala-chai', 'cafe-aloo-paratha', 'cafe-samosa', 'cafe-bun-maska'].includes(p.id)
      ),
    [allCafeProducts]
  );

  const topThree = useMemo(() => allCafeProducts.slice(0, 3), [allCafeProducts]);

  const newlyLaunched = useMemo(() => allCafeProducts.slice(3, 7), [allCafeProducts]);

  const pairsWell = useMemo(
    () =>
      allCafeProducts.filter((p) =>
        ['cafe-samosa', 'cafe-masala-chai', 'cafe-bun-maska', 'cafe-cold-coffee'].includes(p.id)
      ),
    [allCafeProducts]
  );

  const handleSuggest = async () => {
    const q = searchQuery.trim();
    if (!q || suggesting) return;
    setSuggesting(true);
    await onSuggestProduct(q);
    setSuggestedQuery(q);
    setSuggesting(false);
  };

  const scrollToMenu = (filterId: string) => {
    setSelectedFilter(filterId);
    setMenuJumpOpen(false);
    setTimeout(() => {
      menuSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  // Exact Bistro keyboard-keycap 3D white ADD button (with deep emerald base lip)
  const renderBistroAdd = (
    item: ProductItem,
    variant: 'overlay' | 'trapezoid' | 'full' = 'overlay'
  ) => {
    const qty = cart[item.id]?.quantity || 0;
    const widthClass =
      variant === 'full'
        ? 'w-full h-[36px] text-[13px]'
        : variant === 'trapezoid'
        ? 'w-[132px] h-[42px] text-[12.5px]'
        : 'min-w-[66px] h-[28px] px-3 text-[11px]';

    return qty === 0 ? (
      <motion.button
        whileTap={{ scale: 0.95, y: 2 }}
        onClick={(e) => {
          e.stopPropagation();
          onAddToCart(item);
        }}
        className={`bg-white border-[1.5px] border-[#074B27] border-b-[5px] border-b-[#074B27] active:border-b-[2px] text-[#0F172A] font-black uppercase rounded-[11px] shadow-xs cursor-pointer transition-all hover:bg-emerald-50 flex flex-col items-center justify-center leading-tight ${widthClass}`}
      >
        <span>ADD</span>
        {variant === 'trapezoid' && (
          <span className="text-[8.5px] font-extrabold text-[#0C831F] lowercase leading-none mt-0.5">
            fresh prep
          </span>
        )}
      </motion.button>
    ) : (
      <motion.div
        initial={{ scale: 0.94 }}
        animate={{ scale: 1 }}
        onClick={(e) => e.stopPropagation()}
        className={`flex items-center justify-between bg-[#0C831F] border border-[#075813] border-b-[5px] border-b-[#05450E] text-white rounded-[11px] shadow-xs overflow-hidden ${
          variant === 'full' ? 'w-full h-[36px]' : variant === 'trapezoid' ? 'w-[132px] h-[42px]' : 'min-w-[74px] h-[28px]'
        }`}
      >
        <button
          onClick={() => onRemoveFromCart(item.id)}
          className="h-full px-2 hover:bg-black/15 flex items-center justify-center cursor-pointer"
        >
          <Minus className="w-3 h-3 stroke-[2.6]" />
        </button>
        <span className="px-1 text-xs font-black tabular-nums leading-none">{qty}</span>
        <button
          onClick={() => onAddToCart(item)}
          className="h-full px-2 hover:bg-black/15 flex items-center justify-center cursor-pointer"
        >
          <Plus className="w-3 h-3 stroke-[2.6]" />
        </button>
      </motion.div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="relative"
    >
      {!searchQuery && selectedFilter === 'all' && (
        <>
          {/* Section 1: Exact Bistro Emerald "CHECK OUT OUR BESTSELLERS" Band (Image 2) */}
          <div className="bg-gradient-to-b from-[#079948] via-[#06823D] to-[#02642E] pt-2.5 pb-5 text-white relative overflow-hidden">
            <svg
              className="pointer-events-none absolute left-0 top-6 w-14 h-12 text-white/35"
              viewBox="0 0 64 56"
              fill="currentColor"
            >
              <polygon points="0,8 38,22 24,30 58,46 12,34 26,24" />
            </svg>
            <svg
              className="pointer-events-none absolute right-0 top-6 w-14 h-12 text-white/35 scale-x-[-1]"
              viewBox="0 0 64 56"
              fill="currentColor"
            >
              <polygon points="0,8 38,22 24,30 58,46 12,34 26,24" />
            </svg>

            <div className="text-center px-4 mb-3.5 relative z-10">
              <p
                className="text-[18px] font-black uppercase tracking-tight leading-none text-white"
                style={{ WebkitTextStroke: '1.1px #052613', textShadow: '0 2px 0 #052613' }}
              >
                PASSENGERS LOVE OUR
              </p>
              <p
                className="text-[30px] font-black uppercase tracking-tight text-[#C7F938] leading-[1.02] mt-0.5"
                style={{ WebkitTextStroke: '1.3px #052613', textShadow: '0 3px 0 #052613' }}
              >
                POPULAR BITES
              </p>
              <p className="mt-1 text-[11.5px] font-semibold text-white/95">
                Get delicious food in minutes
              </p>
            </div>

            {/* Bestseller Cards with Dark Emerald Overlay Pocket & Crisp White Tactile ADD */}
            <div className="flex gap-3 overflow-x-auto no-scrollbar px-3.5 pb-1 relative z-10">
              {bestsellers.map((item) => {
                const hasDiscount = item.mrp > item.price;
                const pct = hasDiscount
                  ? Math.round(((item.mrp - item.price) / item.mrp) * 100)
                  : 0;
                return (
                  <div
                    key={item.id}
                    onClick={() => onSelectProduct(item)}
                    className="shrink-0 w-[166px] cursor-pointer"
                  >
                    <div className="relative h-[142px] rounded-[18px] overflow-hidden border border-white/25 shadow-md bg-[#004522]">
                      <img loading="lazy" decoding="async"
                        src={item.image_url}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#004522] via-[#004522]/90 to-transparent" />
                      <div className="absolute bottom-2 left-2.5 right-2 flex items-end justify-between gap-1.5">
                        <div className="text-[10px] font-bold text-white leading-tight min-w-0">
                          <div className="flex items-center gap-1">
                            <span className="w-3 h-3 rounded-[3px] border border-[#22C55E] bg-white flex items-center justify-center shrink-0">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#0C831F]" />
                            </span>
                            <span className="truncate">{item.unit}</span>
                          </div>
                          <span className="inline-flex items-center gap-0.5 text-emerald-200 mt-0.5">
                            <Clock className="w-2.5 h-2.5" />{' '}
                            {item.delivery_eta.split('•')[0].trim()}
                          </span>
                        </div>
                        <div className="shrink-0">{renderBistroAdd(item, 'overlay')}</div>
                      </div>
                    </div>

                    <div className="mt-2 px-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[14.5px] font-black text-white">₹{item.price}</span>
                        {hasDiscount && (
                          <>
                            <span className="text-[11px] text-white/65 line-through">
                              ₹{item.mrp}
                            </span>
                            <span className="text-[11px] font-black text-[#C7F938]">
                              {pct}% OFF
                            </span>
                          </>
                        )}
                      </div>
                      <p className="text-[13.5px] font-extrabold text-white leading-tight line-clamp-1 mt-0.5">
                        {item.name}
                      </p>
                      <p className="text-[10.5px] font-semibold text-[#5EE896] mt-0.5 flex items-center gap-1">
                        <Flame className="w-3 h-3 shrink-0" /> Fresh ANVT Kitchen
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: HOT BREWS SERVED HOT Pastel-Mint Strip (Bistro Images 2 & 3) */}
          {warmCombos.length > 0 && (
            <div
              className={`border-b ${
                isDark
                  ? 'bg-gradient-to-b from-[#0E2419] to-[#0C0F14] border-white/[0.06]'
                  : 'bg-gradient-to-b from-[#CCF6DC] via-[#EEFCF3] to-[#FFFFFF] border-slate-100'
              } pt-4 pb-5`}
            >
              <div className="text-center px-4 mb-3.5">
                <p
                  className={`text-[18px] font-serif italic font-bold tracking-wide ${
                    isDark ? 'text-emerald-200' : 'text-[#074B27]'
                  }`}
                >
                  WINTER &amp; EXPRESS{' '}
                  <span className="uppercase not-italic font-black">SERVED HOT</span>
                </p>
                <p
                  className={`text-[10.5px] font-semibold ${
                    isDark ? 'text-slate-400' : 'text-[#0C6A36]'
                  }`}
                >
                  ✦ Freshly Prepared for ANVT Halt ✦
                </p>
              </div>

              <div className="flex gap-3 overflow-x-auto no-scrollbar px-3.5 pb-1">
                {warmCombos.map((item) => {
                  const hasDiscount = item.mrp > item.price;
                  const pct = hasDiscount
                    ? Math.round(((item.mrp - item.price) / item.mrp) * 100)
                    : 0;
                  return (
                    <div
                      key={item.id}
                      onClick={() => onSelectProduct(item)}
                      className={`shrink-0 w-[160px] rounded-[20px] p-2.5 border flex flex-col justify-between cursor-pointer ${
                        isDark
                          ? 'bg-[#161B24] border-white/10'
                          : 'bg-white border-emerald-100 shadow-xs'
                      }`}
                    >
                      <div>
                        <div className="relative h-[108px] rounded-2xl overflow-hidden bg-emerald-50/70">
                          <span className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded bg-[#0C831F] text-white text-[8.5px] font-black uppercase tracking-wider shadow-xs">
                            SERVED HOT
                          </span>
                          <img loading="lazy" decoding="async"
                            src={item.image_url}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="mt-2 flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                          <span className="w-3 h-3 rounded-[3px] border border-[#0C831F] bg-white inline-flex items-center justify-center shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#0C831F]" />
                          </span>
                          <span>{item.unit}</span>
                          <span>•</span>
                          <span>{item.delivery_eta.split('•')[0].trim()}</span>
                        </div>

                        <div className="mt-1 flex items-center gap-1.5">
                          <span className="text-[14px] font-black">₹{item.price}</span>
                          {hasDiscount && (
                            <>
                              <span className="text-[11px] text-slate-400 line-through">
                                ₹{item.mrp}
                              </span>
                              <span className="text-[10.5px] font-extrabold text-[#2563EB]">
                                {pct}% OFF
                              </span>
                            </>
                          )}
                        </div>

                        <p className="text-[12.5px] font-extrabold line-clamp-1 mt-0.5">
                          {item.name}
                        </p>
                        <p className="text-[10px] font-bold text-[#0C831F] flex items-center gap-1 mt-0.5">
                          <Flame className="w-2.5 h-2.5 shrink-0" /> Served hot onboard
                        </p>
                      </div>

                      <div className="mt-2.5 flex justify-center">
                        {renderBistroAdd(item, 'trapezoid')}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Section 3: Exact Restored "WHAT'S ON YOUR MIND? ■" 3-Column Bistro Halo Grid */}
          <div className="px-4 pt-6">
            <h3
              className={`text-[19px] font-black italic tracking-tight uppercase flex items-baseline ${
                isDark ? 'text-white' : 'text-[#0F172A]'
              }`}
            >
              <span>WHAT&apos;S ON YOUR MIND?</span>
              <span className="inline-block w-2 h-2 bg-[#0C831F] ml-1.5" />
            </h3>
            <div className="mt-3.5 grid grid-cols-3 gap-x-3 gap-y-4">
              {CAFE_MINDS.map((m, idx) => (
                <button
                  key={`${m.label}-${idx}`}
                  onClick={() => scrollToMenu(m.id)}
                  className="flex flex-col items-center text-center cursor-pointer group"
                >
                  <div className="relative w-[84px] h-[74px] flex items-center justify-center">
                    <div
                      className={`absolute inset-x-1 top-2 bottom-1 rounded-full ${
                        isDark ? 'bg-emerald-500/18' : 'bg-[#D6F9E2]'
                      }`}
                    />
                    <img loading="lazy" decoding="async"
                      src={m.img}
                      alt={m.label}
                      className="relative z-10 w-[72px] h-[72px] rounded-full object-cover border-2 border-white shadow-sm group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <span
                    className={`mt-1.5 text-[11.5px] font-bold leading-tight ${
                      isDark ? 'text-slate-200' : 'text-slate-800'
                    }`}
                  >
                    {m.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Section 4: Clean Lifted TRAIN FAMOUS Podium Carousel (Photo fully clear of podium & zero fake stars!) */}
          <div className="mt-6">
            <div
              className={`pt-4 pb-6 relative overflow-hidden border-y ${
                isDark
                  ? 'bg-gradient-to-b from-[#112418] to-[#0C0F14] border-white/[0.06]'
                  : 'bg-gradient-to-b from-[#D2FCE2] via-[#ECFEF3] to-white border-emerald-100'
              }`}
            >
              <div className="text-center px-4 mb-3">
                <span className="inline-block px-3 py-0.5 rounded-full bg-[#0C831F]/12 text-[#0C831F] text-[9.5px] font-black uppercase tracking-[0.2em] mb-1">
                  Kitchen Signatures at ANVT
                </span>
                <p className="text-[25px] font-black italic tracking-tight uppercase leading-none">
                  <span className={isDark ? 'text-white' : 'text-[#0F172A]'}>TRAIN </span>
                  <span className="text-[#0C831F]">FAMOUS</span>
                </p>
              </div>

              <div className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory px-10 pb-2">
                {topThree.map((item, idx) => {
                  const hasDiscount = item.mrp > item.price;
                  const pct = hasDiscount
                    ? Math.round(((item.mrp - item.price) / item.mrp) * 100)
                    : 0;
                  return (
                    <div
                      key={item.id}
                      onClick={() => onSelectProduct(item)}
                      className="shrink-0 w-[238px] snap-center flex flex-col items-center justify-between text-center cursor-pointer active:scale-[0.985] transition-transform"
                    >
                      <div className="w-full flex flex-col items-center">
                        <div className="relative pt-1 pb-2 flex flex-col items-center">
                          <div className="relative z-20 w-[136px] h-[136px] rounded-full overflow-hidden border-[3.5px] border-white shadow-[0_14px_28px_rgba(4,75,33,0.22)]">
                            <img loading="lazy" decoding="async"
                              src={item.image_url}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="relative z-10 -mt-3 w-[196px] h-[44px] rounded-[50%] bg-gradient-to-b from-[#22E075] to-[#088D40] border-b-[6px] border-[#045C27] shadow-[0_10px_22px_rgba(8,141,64,0.3)] flex items-center justify-center pt-1">
                            <span className="bg-[#043918] text-[#C7F938] text-[11px] font-black px-3 py-0.5 rounded-full border border-emerald-400/35 shadow-xs">
                              #{idx + 1} Signature
                            </span>
                          </div>
                        </div>

                        <div className="mt-1 flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-500">
                          <span className="w-3 h-3 rounded-[3px] border border-[#0C831F] bg-white flex items-center justify-center shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#0C831F]" />
                          </span>
                          <span>{item.unit}</span>
                          <span>•</span>
                          <span>{item.delivery_eta.split('•')[0].trim()}</span>
                        </div>

                        <div className="mt-1 flex items-center justify-center gap-1.5">
                          <span
                            className={`text-[16.5px] font-black ${
                              isDark ? 'text-white' : 'text-slate-900'
                            }`}
                          >
                            ₹{item.price}
                          </span>
                          {hasDiscount && (
                            <>
                              <span className="text-xs text-slate-400 line-through">₹{item.mrp}</span>
                              <span className="text-[11px] font-extrabold text-[#2563EB]">
                                {pct}% OFF
                              </span>
                            </>
                          )}
                        </div>

                        <p className="text-[14px] font-extrabold line-clamp-2 min-h-[36px] flex items-center justify-center leading-tight mt-0.5 px-2">
                          {item.name}
                        </p>
                      </div>

                      <div className="mt-2.5">{renderBistroAdd(item, 'trapezoid')}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Section 5: Crisp High-Contrast NEWLY LAUNCHED Bistro Cards */}
          {newlyLaunched.length > 0 && (
            <div className="mt-4 mx-3 rounded-[28px] bg-gradient-to-b from-[#EAFDF1] via-[#F5FEF8] to-white border border-emerald-200/75 py-5">
              <div className="text-center px-4 mb-4">
                <span className="inline-block px-3 py-0.5 rounded-full bg-[#0C831F] text-white text-[9.5px] font-black uppercase tracking-[0.18em] mb-1">
                  Fresh Kitchen Drops
                </span>
                <p className="text-[24px] font-black italic tracking-tight uppercase leading-none">
                  <span className="text-[#0F172A]">NEWLY </span>
                  <span className="text-[#0C831F]">LAUNCHED</span>
                </p>
              </div>

              <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory px-4 pb-1">
                {newlyLaunched.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => onSelectProduct(item)}
                    className="shrink-0 w-[212px] snap-center rounded-[26px] p-3.5 bg-gradient-to-b from-[#0C8A41] via-[#07662F] to-[#04451E] text-white flex flex-col items-center justify-between text-center shadow-[0_12px_26px_rgba(4,75,33,0.28)] cursor-pointer relative overflow-hidden border border-emerald-400/25 active:scale-[0.985] transition-transform"
                  >
                    <div className="w-full flex flex-col items-center">
                      <span className="self-start text-[8.5px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-[#C7F938] text-[#052613]">
                        New Drop
                      </span>
                      <div className="w-[124px] h-[124px] rounded-full overflow-hidden border-[3px] border-white/95 shadow-lg mt-1.5">
                        <img loading="lazy" decoding="async"
                          src={item.image_url}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="-mt-4 px-4 py-0.5 rounded-full bg-[#033A19] border border-emerald-400/45 shadow-sm relative z-10">
                        <span className="text-[16.5px] font-black text-[#C7F938]">
                          ₹{item.price}
                        </span>
                      </div>

                      <div className="mt-2 flex items-center justify-center gap-1 text-[10.5px] font-semibold text-emerald-100">
                        <span className="w-3 h-3 rounded-[3px] border border-emerald-400 bg-white flex items-center justify-center shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#0C831F]" />
                        </span>
                        <span>{item.unit}</span>
                        <span>•</span>
                        <span>{item.delivery_eta.split('•')[0].trim()}</span>
                      </div>

                      <p className="mt-1 text-[13.5px] font-extrabold line-clamp-2 min-h-[34px] flex items-center justify-center leading-tight">
                        {item.name}
                      </p>
                    </div>

                    <div className="mt-3 w-full">{renderBistroAdd(item, 'full')}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Section 6: EXPLORE OUR MENU + Bordered Bistro Pills + 2-Col Bistro Grid (Images 6 & 8) */}
      <div ref={menuSectionRef} className="pt-7 px-3.5">
        <p
          className={`text-[11px] font-bold uppercase tracking-[0.2em] text-center mb-3 ${
            isDark ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {searchQuery ? `SEARCH RESULTS FOR "${searchQuery.toUpperCase()}"` : 'EXPLORE OUR MENU'}
        </p>

        <div className="flex flex-wrap justify-center gap-2 pb-3.5">
          {[
            { id: 'all', label: 'All Bites', dotColor: 'bg-[#0C831F]' },
            { id: 'bestseller', label: 'Popular Bites', dotColor: 'bg-sky-500' },
            { id: 'under-79', label: 'Under ₹79', dotColor: 'bg-amber-500' },
            ...cafeCategories.map((c) => ({
              id: c.id,
              label: c.name,
              dotColor: 'bg-emerald-600',
            })),
          ].map((f) => {
            const active = selectedFilter === f.id;
            return (
              <button
                key={f.id}
                onClick={() => setSelectedFilter(active && f.id !== 'all' ? 'all' : f.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0C831F] border-[#075813] text-white shadow-xs'
                    : isDark
                    ? 'bg-[#171B24] border-white/10 text-slate-300'
                    : 'bg-white border-slate-200/90 text-slate-800 shadow-[0_2px_6px_rgba(15,23,42,0.03)]'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${active ? 'bg-white' : f.dotColor}`} />
                <span>{f.label}</span>
              </button>
            );
          })}
        </div>

        {/* Empty Search State */}
        {filteredCafeProducts.length === 0 ? (
          <div className="space-y-6 mt-2">
            <div
              className={`rounded-3xl border p-5 text-center space-y-3 ${
                isDark ? 'bg-[#161A22] border-white/10' : 'bg-white border-slate-200 shadow-xs'
              }`}
            >
              <p className={`text-sm font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Didn&apos;t find &ldquo;{searchQuery}&rdquo;? Tell us!
              </p>
              <p className="text-xs text-slate-500">
                Suggest this snack or drink and our kitchen team will review adding it.
              </p>
              {searchQuery.trim() && (
                <div>
                  {suggestedQuery === searchQuery.trim() ? (
                    <div className="inline-flex items-center gap-1.5 bg-emerald-500/15 text-[#0C831F] px-4 py-2 rounded-xl text-xs font-extrabold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Added &ldquo;{suggestedQuery}&rdquo; to our wishlist!</span>
                    </div>
                  ) : (
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      onClick={handleSuggest}
                      disabled={suggesting}
                      className="inline-flex items-center gap-2 bg-[#0C831F] border-b-[3px] border-[#064E11] text-white px-5 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-60"
                    >
                      {suggesting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>Add Item / Suggest Us</span>
                    </motion.button>
                  )}
                </div>
              )}
            </div>

            <div>
              <h4
                className={`text-[15px] font-extrabold mb-3 ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                Shop other items
              </h4>
              <div className="grid grid-cols-2 gap-3">
                {allCafeProducts.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    onClick={() => onSelectProduct(item)}
                    className={`rounded-2xl border p-2.5 cursor-pointer ${
                      isDark
                        ? 'bg-[#161A22] border-white/[0.08]'
                        : 'bg-white border-slate-200/80 shadow-xs'
                    }`}
                  >
                    <div className="relative h-[126px] rounded-xl overflow-hidden">
                      <img loading="lazy" decoding="async"
                        src={item.image_url}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute bottom-2 right-2">
                        {renderBistroAdd(item, 'overlay')}
                      </div>
                    </div>
                    <p className="mt-2 text-xs font-extrabold line-clamp-1">{item.name}</p>
                    <p className="text-xs font-black text-[#0C831F] mt-0.5">₹{item.price}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-5 mt-1">
            {filteredCafeProducts.map((item) => (
              <div
                key={item.id}
                onClick={() => onSelectProduct(item)}
                className="flex flex-col cursor-pointer"
              >
                <div className="relative h-[148px] rounded-[20px] overflow-hidden border border-black/5 shadow-xs">
                  <img
                    src={item.image_url}
                    alt={item.name}
                    loading="lazy"
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute bottom-2 right-2">
                    {renderBistroAdd(item, 'overlay')}
                  </div>
                </div>

                <div className="mt-2 px-0.5">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-slate-400">
                    <span className="w-3 h-3 rounded-[3px] border border-[#0C831F] bg-white flex items-center justify-center shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0C831F]" />
                    </span>
                    <span>{item.unit}</span>
                    <span>•</span>
                    <span>{item.delivery_eta.split('•')[0].trim()}</span>
                  </div>

                  <div className="mt-1 flex items-center gap-1.5">
                    <span
                      className={`text-[15px] font-black ${
                        isDark ? 'text-white' : 'text-[#0F172A]'
                      }`}
                    >
                      ₹{item.price}
                    </span>
                    {item.mrp > item.price && (
                      <span className="text-xs text-slate-400 line-through">₹{item.mrp}</span>
                    )}
                  </div>

                  <h4
                    className={`mt-0.5 text-[13.5px] font-extrabold leading-tight line-clamp-2 ${
                      isDark ? 'text-slate-100' : 'text-[#0F172A]'
                    }`}
                  >
                    {item.name}
                  </h4>

                  <p className="mt-1 text-[11px] text-slate-500 line-clamp-2 leading-snug">
                    ✦ {item.description}
                  </p>

                  {item.is_featured && (
                    <span className="inline-block mt-1 text-[10.5px] font-extrabold text-[#0C831F]">
                      Top Pick
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 7: PAIRS WELL WITH Mint Carousel (Bistro Image 9) */}
      {!searchQuery && pairsWell.length > 0 && (
        <div
          className={`mt-7 py-5 px-3.5 ${
            isDark ? 'bg-[#111C15]' : 'bg-gradient-to-b from-[#DCFCE7]/85 to-[#F0FDF4]'
          }`}
        >
          <p
            className={`text-center text-[20px] font-black italic tracking-tight uppercase mb-3.5 ${
              isDark ? 'text-white' : 'text-[#0F172A]'
            }`}
          >
            PAIRS WELL WITH
          </p>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {pairsWell.map((item, idx) => (
              <div
                key={item.id}
                onClick={() => onSelectProduct(item)}
                className={`shrink-0 w-[138px] rounded-[20px] p-2.5 border relative overflow-hidden cursor-pointer ${
                  isDark
                    ? 'bg-[#171B24] border-white/10'
                    : 'bg-white border-emerald-100 shadow-xs'
                }`}
              >
                {idx === 0 && (
                  <span className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-md bg-[#0C831F] text-white text-[9px] font-black uppercase tracking-wider shadow-xs">
                    TOP PICK
                  </span>
                )}
                <div className="relative h-[96px] rounded-2xl overflow-hidden">
                  <img loading="lazy" decoding="async"
                    src={item.image_url}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-1.5 right-1.5">
                    {renderBistroAdd(item, 'overlay')}
                  </div>
                </div>
                <p className="mt-2 text-[12px] font-extrabold line-clamp-2 leading-tight">
                  {item.name}
                </p>
                <p className="mt-1 text-[13px] font-black text-[#0C831F]">₹{item.price}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Elevated "Why Choose RailQuick Cafe?" Trust Card + Dish Suggestion Card */}
      <div className="px-3.5 mt-6 space-y-4">
        <div
          className={`rounded-[26px] border overflow-hidden ${
            isDark
              ? 'bg-[#161A22] border-white/[0.08]'
              : 'bg-white border-emerald-200/80 shadow-[0_8px_24px_rgba(12,131,31,0.08)]'
          }`}
        >
          <div className="bg-gradient-to-r from-[#075813] via-[#0C831F] to-[#12992A] px-5 py-4 text-white">
            <span className="inline-block text-[9px] font-black uppercase tracking-[0.2em] bg-[#C7F938] text-[#052613] px-2.5 py-0.5 rounded-full">
              ANVT Cloud Kitchen Promise
            </span>
            <h3 className="text-[18px] font-black tracking-tight mt-1.5">
              Why choose RailQuick Cafe?
            </h3>
            <p className="text-[11.5px] text-emerald-100 font-medium mt-0.5">
              Cooked fresh in our dedicated Anand Vihar station kitchen — never sourced from platform vendors.
            </p>
          </div>

          <div className="p-4 grid grid-cols-2 gap-2.5">
            {[
              {
                Icon: ChefHat,
                title: 'Own Station Kitchen',
                sub: 'RO water, clean prep & verified chefs',
                badgeBg: 'bg-emerald-500/12 text-[#0C831F]',
              },
              {
                Icon: Flame,
                title: '15-Min Pre-Arrival',
                sub: 'Timed fresh right before ANVT halt',
                badgeBg: 'bg-amber-500/12 text-amber-600',
              },
              {
                Icon: ShieldCheck,
                title: 'Tamper-Sealed Hot',
                sub: 'Thermal pouch straight to your berth',
                badgeBg: 'bg-sky-500/12 text-sky-600',
              },
              {
                Icon: UtensilsCrossed,
                title: 'Train-Safe Recipes',
                sub: 'Spill-proof packs easy to enjoy onboard',
                badgeBg: 'bg-rose-500/12 text-rose-600',
              },
            ].map(({ Icon, title, sub, badgeBg }) => (
              <div
                key={title}
                className={`rounded-2xl border p-3 space-y-1.5 ${
                  isDark ? 'bg-[#10141C] border-white/[0.06]' : 'bg-[#F8FAFC] border-slate-200/75'
                }`}
              >
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${badgeBg}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <p className={`text-[12px] font-black leading-tight ${isDark ? 'text-white' : 'text-[#0F172A]'}`}>
                  {title}
                </p>
                <p className="text-[10.5px] text-slate-500 leading-snug">{sub}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Clean Dish Request Card — zero Chef Desk pill or preset pills */}
        <div
          className={`rounded-[24px] border p-4 space-y-3 ${
            isDark
              ? 'bg-[#141821] border-white/[0.08]'
              : 'bg-white border-slate-200/90 shadow-xs'
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/12 text-[#0C831F] border border-[#0C831F]/20 flex items-center justify-center shrink-0">
              <UtensilsCrossed className="w-4 h-4" />
            </div>
            <div>
              <p className={`text-[14.5px] font-black leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Request a Dish or Beverage
              </p>
              <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                Tell our ANVT kitchen what you&apos;d like added to the menu
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              value={cafeSuggestion}
              onChange={(e) => {
                setCafeSuggestion(e.target.value);
                setCafeSuggestSaved(false);
              }}
              placeholder="Write a dish, drink or combo..."
              className={`flex-1 h-11 rounded-xl border px-3.5 text-xs font-semibold focus:outline-none focus:border-[#0C831F] ${
                isDark
                  ? 'bg-[#0C0F14] border-white/15 text-white placeholder:text-slate-500'
                  : 'bg-white border-emerald-200 text-slate-900 placeholder:text-slate-400'
              }`}
            />
            <motion.button
              whileTap={{ scale: 0.96, y: 1.5 }}
              type="button"
              disabled={!cafeSuggestion.trim() || cafeSuggestSending}
              onClick={async () => {
                const q = cafeSuggestion.trim();
                if (!q) return;
                setCafeSuggestSending(true);
                await onSuggestProduct(q);
                setCafeSuggestSending(false);
                setCafeSuggestSaved(true);
                setCafeSuggestion('');
              }}
              className="h-11 px-4 rounded-xl bg-[#0C831F] border border-[#075813] border-b-[4px] border-b-[#05450E] active:border-b-[1.5px] text-white font-black text-xs cursor-pointer disabled:opacity-50 shrink-0"
            >
              {cafeSuggestSending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : cafeSuggestSaved ? (
                'Sent ✓'
              ) : (
                'Suggest Dish'
              )}
            </motion.button>
          </div>
        </div>
      </div>

      {/* Swish Signature "CRAVE IT / RAILQUICK IT" Paper Delivery Bag Footer Pinned Cleanly at Very Bottom */}
      <div
        ref={footerRef}
        className={`mt-6 pt-7 pb-20 px-4 flex flex-col items-center text-center border-t select-none ${
          isDark
            ? 'border-white/[0.06] bg-gradient-to-b from-transparent via-[#0B0E14] to-[#080A0F]'
            : 'border-slate-200/70 bg-gradient-to-b from-[#FFFFFF] via-[#F5F9F6] to-[#E8F1EB]'
        }`}
      >
        <p
          className={`text-[30px] font-serif italic font-bold leading-none tracking-tight ${
            isDark ? 'text-slate-600' : 'text-slate-400/90'
          }`}
        >
          Crave it
        </p>
        <p
          className={`text-[34px] font-black italic uppercase tracking-tight leading-none mt-0.5 ${
            isDark ? 'text-slate-500' : 'text-slate-300'
          }`}
        >
          RAILQUICK IT
        </p>

        <div className="mt-5 flex items-center justify-center gap-5 w-full max-w-[340px]">
          <p className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400 leading-snug text-right w-20">
            FRESH
            <br />
            QUICK
            <br />
            DELICIOUS
          </p>

          {/* Realistic 3D Matte Kraft-White & Emerald Sticker Kitchen Bag Illustration */}
          <div className="w-[92px] h-[108px] relative flex items-center justify-center shrink-0">
            <svg viewBox="0 0 100 116" className="w-full h-full drop-shadow-[0_14px_20px_rgba(15,23,42,0.18)]">
              <defs>
                <linearGradient id="bagFront" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="100%" stopColor="#E9EEF2" />
                </linearGradient>
                <linearGradient id="bagSide" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#CFD8DF" />
                  <stop offset="100%" stopColor="#B8C4CD" />
                </linearGradient>
              </defs>
              {/* Soft ground shadow */}
              <ellipse cx="50" cy="108" rx="34" ry="5" fill="rgba(15,23,42,0.14)" />
              {/* Bag side gusset */}
              <polygon points="78,18 90,98 76,104 72,22" fill="url(#bagSide)" />
              {/* Main front panel */}
              <polygon points="18,18 78,18 76,104 12,102" fill="url(#bagFront)" stroke="#D8E0E6" strokeWidth="1.2" />
              {/* Top folded lip */}
              <polygon points="18,18 78,18 79,32 17,32" fill="#F8FAFC" stroke="#DFE6EC" strokeWidth="1.2" />
              <line x1="17" y1="32" x2="79" y2="32" stroke="#CBD5E1" strokeWidth="1" />
              {/* Green circular seal sticker */}
              <circle cx="48" cy="31" r="8" fill="#16A34A" stroke="#FFFFFF" strokeWidth="1.2" />
              <path
                d="M48 26.2 L49.4 29.6 L52.8 31 L49.4 32.4 L48 35.8 L46.6 32.4 L43.2 31 L46.6 29.6 Z"
                fill="#C7F938"
              />
              {/* Brand mark */}
              <text
                x="45"
                y="90"
                textAnchor="middle"
                fill="#16A34A"
                fontSize="12"
                fontWeight="900"
                fontFamily="system-ui, sans-serif"
                letterSpacing="-0.4"
              >
                RailQuick
              </text>
            </svg>
          </div>

          <p className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400 leading-snug text-left w-24">
            FRESH FOOD
            <br />
            DELIVERED AT
            <br />
            YOUR SEAT
          </p>
        </div>
      </div>

      {/* Swish Pastel-Mint Floating "Menu" Pill Button — Centered ONLY over Menu Content, Auto-Hides on Footer or Active Cart! */}
      <motion.div
        animate={{
          y: hideMenuOnFooter || hasCartItems ? 60 : 0,
          opacity: hideMenuOnFooter || hasCartItems ? 0 : 1,
          scale: hideMenuOnFooter || hasCartItems ? 0.9 : 1,
        }}
        transition={{ duration: 0.2 }}
        style={{ bottom: `${(navVisible ? 74 : 18) + (hasLiveOrderBanner ? 66 : 0)}px` }}
        className={`fixed left-1/2 -translate-x-1/2 z-30 ${
          hideMenuOnFooter || hasCartItems ? 'pointer-events-none' : ''
        }`}
      >
        <motion.button
          whileTap={{ scale: 0.94, y: 2 }}
          onClick={() => setMenuJumpOpen(true)}
          className="px-5 py-2.5 rounded-full bg-[#DCFCE7] border-[1.5px] border-[#15803D] border-b-[4.5px] border-b-[#065F46] active:border-b-[2px] text-[#065F46] shadow-[0_10px_24px_rgba(22,163,74,0.24)] flex items-center gap-2 cursor-pointer font-black text-[13.5px]"
        >
          <UtensilsCrossed className="w-4 h-4 stroke-[2.4]" />
          <span>Menu</span>
        </motion.button>
      </motion.div>

      {/* Upgraded Bistro Menu Quick-Jump Drawer with Thumbnails & Category Counts */}
      <AnimatePresence>
        {menuJumpOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMenuJumpOpen(false)}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end justify-center p-4"
          >
            <motion.div
              initial={{ y: 40, scale: 0.94 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 40, scale: 0.94 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-[380px] rounded-[28px] border p-4 shadow-2xl ${
                isDark
                  ? 'bg-[#161A22] border-white/10 text-white'
                  : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <div className="w-10 h-1 rounded-full bg-slate-300/60 mx-auto mb-3" />
              <div className="flex items-center justify-between mb-3.5 px-1">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-[#0C831F] flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-black text-base leading-none">Cafe Menu</h4>
                    <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
                      Jump directly to any fresh kitchen section
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setMenuJumpOpen(false)}
                  className="p-2 rounded-full bg-slate-500/10 hover:bg-slate-500/20 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 max-h-[55dvh] overflow-y-auto pr-0.5">
                {[
                  {
                    id: 'all',
                    label: 'Full Kitchen Menu',
                    sub: 'Everything cooked at ANVT',
                    img: '/cafe/masala-chai.jpg',
                    count: allCafeProducts.length,
                  },
                  {
                    id: 'bestseller',
                    label: 'Popular Bites',
                    sub: 'Most re-ordered on trains',
                    img: '/cafe/samosa.jpg',
                    count: bestsellers.length,
                  },
                  ...cafeCategories.map((c) => {
                    const items = allCafeProducts.filter((p) => p.category_id === c.id);
                    return {
                      id: c.id,
                      label: c.name,
                      sub: 'Freshly prepared to order',
                      img: items[0]?.image_url || '/cafe/grilled-sandwich.jpg',
                      count: items.length,
                    };
                  }),
                ].map((sec) => {
                  const active = selectedFilter === sec.id;
                  return (
                    <button
                      key={sec.id}
                      onClick={() => scrollToMenu(sec.id)}
                      className={`w-full flex items-center justify-between p-2.5 rounded-2xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#0C831F] border-[#075813] border-b-[3px] border-b-[#05450E] text-white'
                          : isDark
                          ? 'bg-[#1D222D] border-white/[0.06] hover:border-emerald-500/40'
                          : 'bg-slate-50/90 border-slate-200/80 hover:bg-emerald-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img loading="lazy" decoding="async"
                          src={sec.img}
                          alt={sec.label}
                          className="w-10 h-10 rounded-xl object-cover shrink-0 border border-white/25 shadow-2xs"
                        />
                        <div className="text-left min-w-0">
                          <p className="text-[13px] font-black leading-tight truncate">{sec.label}</p>
                          <p
                            className={`text-[10.5px] font-medium truncate ${
                              active ? 'text-emerald-100' : 'text-slate-400'
                            }`}
                          >
                            {sec.sub}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-black shrink-0 ${
                          active
                            ? 'bg-white/20 text-white'
                            : isDark
                            ? 'bg-white/10 text-slate-200'
                            : 'bg-white border border-slate-200 text-slate-700'
                        }`}
                      >
                        {sec.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
