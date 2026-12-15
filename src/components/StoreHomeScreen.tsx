import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  ChevronDown,
  User as UserIcon,
  ShoppingBag,
  Droplets,
  Cookie,
  Pill,
  Headphones,
  Sparkles,
  Plus,
  Minus,
  Star,
  Clock,
  ArrowRight,
  TrainFront,
  X,
  CheckCircle2,
  Package,
  Coffee,
  Send,
  Loader2,
  MapPin,
  ChevronRight,
  Navigation,
  UtensilsCrossed,
  ArrowLeft,
  Lock,
  Heart,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import type {
  AppTheme,
  CartItem,
  CategoryItem,
  JourneyContext,
  OrderRecord,
  ProductItem,
  StoreSettings,
  StoreTab,
  StoreVertical,
  UserProfile,
} from '../types';
import { CafeView } from './CafeView';
import { CafeClosedCard } from './CafeClosedCard';
import { BlinkitOrderTracker } from './BlinkitOrderTracker';
import { useBackHandler } from '../lib/backHandler';
import type { AnvtCutoffState } from '../lib/anvtTimer';

interface StoreHomeScreenProps {
  theme: AppTheme;
  user: UserProfile;
  journey: JourneyContext;
  storeSettings: StoreSettings;
  anvtCutoff?: AnvtCutoffState;
  categories: CategoryItem[];
  products: ProductItem[];
  cart: Record<string, CartItem>;
  orders: OrderRecord[];
  activeTab: StoreTab;
  isCheckoutOpen?: boolean;
  onTabChange: (tab: StoreTab) => void;
  onAddToCart: (product: ProductItem) => void;
  onRemoveFromCart: (productId: string) => void;
  onSelectProduct: (product: ProductItem) => void;
  onOpenCart: () => void;
  onOpenAccount: () => void;
  onOpenContact?: () => void;
  onOrderUpdated?: (order: OrderRecord) => void;
  onHeaderColorChange?: (hex: string) => void;
  onSwitchTrain: () => void;
  onUpdateSeat: (coach: string, seat: string) => void;
}

const ESSENTIALS_TYPING = [
  'Bisleri water',
  'Kurkure masala',
  'Dolo 650',
  "Lay's chips",
  'Type-C charger',
  'Vicks VapoRub',
];

const CAFE_TYPING = [
  'samosa, chai...',
  'Aloo Paratha',
  'Cold Coffee',
  'Cheese Sandwich',
  'Peri-Peri Fries',
  'Gulab Jamun',
];

const HOME_ALL_SLIDES = [
  {
    id: 'railquick-hub',
    topHex: '#16A34A',
    heroImage: '/assets/hero-bg-green.jpg',
    headerGradient: 'from-[#16A34A] via-[#0E7A36] to-[#083B1C]',
    badge: 'RAILQUICK SEAT EXPRESS',
    titleLine1: 'EVERYTHING YOU NEED',
    titleLine2: 'AT YOUR BERTH',
    badgeColor: 'text-[#DCFCE7]',
    cutouts: ['/products/lays-magic-masala.png', '/products/bisleri-1l.png', '/products/dolo-650.png'],
  },
  {
    id: 'route-speed',
    topHex: '#0E7490',
    heroImage: '/assets/hero-bg-cyan.jpg',
    headerGradient: 'from-[#0E7490] via-[#0B5373] to-[#062C43]',
    badge: '10-MIN HALT HANDOVER',
    titleLine1: 'CHILLED DRINKS TO',
    titleLine2: 'YOUR COACH SEAT',
    badgeColor: 'text-[#CFFAFE]',
    cutouts: ['/products/red-bull.png', '/products/thums-up-can.jpg', '/products/amul-kool.png'],
  },
  {
    id: 'journey-value',
    topHex: '#C25E12',
    heroImage: '/assets/hero-bg-amber.jpg',
    headerGradient: 'from-[#C25E12] via-[#923E0A] to-[#431407]',
    badge: 'RAILQUICK SEAT EXPERIENCE',
    titleLine1: 'CRUNCHY SNACKS &',
    titleLine2: 'TRAVEL ESSENTIALS',
    badgeColor: 'text-[#FEF08A]',
    cutouts: ['/products/maggi-cuppa.png', '/products/doritos.png', '/products/bourbon.png'],
  },
  {
    id: 'trusted-care',
    topHex: '#0F766E',
    heroImage: '/assets/hero-bg-teal.jpg',
    headerGradient: 'from-[#0F766E] via-[#0D5852] to-[#053533]',
    badge: 'ANVT HUB ASSURED',
    titleLine1: 'SLEEP COMFORT &',
    titleLine2: 'HEALTH CARE PACKS',
    badgeColor: 'text-[#CCFBF1]',
    cutouts: ['/products/neck-pillow.jpg', '/products/eno-fruit-salt.jpg', '/products/odomos-spray.jpg'],
  },
];

// Isolated typing input so 75ms cursor updates never re-render StoreHomeScreen grid cards!
const TypingSearchField: React.FC<{
  isCafe: boolean;
  isClosedYellow: boolean;
  searchQuery: string;
  onChange: (val: string) => void;
}> = React.memo(({ isCafe, isClosedYellow, searchQuery, onChange }) => {
  const [typedText, setTypedText] = useState('');

  useEffect(() => {
    const phrases = isCafe ? CAFE_TYPING : ESSENTIALS_TYPING;
    let phraseIdx = 0;
    let charIdx = 0;
    let deleting = false;
    let pauseTicks = 0;

    setTypedText('');
    const timer = setInterval(() => {
      const current = phrases[phraseIdx];
      if (pauseTicks > 0) {
        pauseTicks -= 1;
        return;
      }
      if (!deleting) {
        charIdx += 1;
        setTypedText(current.slice(0, charIdx));
        if (charIdx >= current.length) {
          deleting = true;
          pauseTicks = 18;
        }
      } else {
        charIdx -= 1;
        setTypedText(current.slice(0, charIdx));
        if (charIdx <= 0) {
          deleting = false;
          phraseIdx = (phraseIdx + 1) % phrases.length;
          pauseTicks = 4;
        }
      }
    }, 75);

    return () => clearInterval(timer);
  }, [isCafe]);

  return (
    <input
      value={searchQuery}
      onChange={(e) => onChange(e.target.value)}
      placeholder={isCafe ? `Search for ${typedText}` : `Search "${typedText}"`}
      className={`w-full bg-transparent text-[13.5px] font-medium focus:outline-none ${
        isCafe
          ? 'text-slate-900 placeholder:text-slate-500'
          : isClosedYellow
          ? 'text-[#1A1607] placeholder:text-[#6B571A]'
          : 'text-white placeholder:text-white/85'
      }`}
    />
  );
});

const ESSENTIALS_CATEGORY_THEMES: Record<
  string,
  {
    topHex: string;
    bgGradient: string;
    compactHero?: boolean;
    badge: string;
    titleLine1: string;
    titleLine2: string;
    subtitle?: string;
    badgeColor: string;
    cutouts: string[];
  }
> = {
  all: {
    topHex: '#06341A',
    bgGradient: 'from-[#06341A] via-[#0B5529]',
    compactHero: true,
    badge: 'SEAT-SIDE ESSENTIALS',
    titleLine1: 'SNACKS, DRINKS',
    titleLine2: '& TRAVEL CARE',
    badgeColor: 'text-[#F8CB46]',
    cutouts: [
      '/products/lays-magic-masala.png',
      '/products/red-bull.png',
      '/products/kurkure-masala-munch.png',
    ],
  },
  'water-drinks': {
    topHex: '#034C7A',
    bgGradient: 'from-[#034C7A] via-[#0284C7]',
    badge: 'CHILLED HYDRATION',
    titleLine1: 'COLD WATER',
    titleLine2: '& BEVERAGES',
    badgeColor: 'text-[#BAE6FD]',
    cutouts: ['/products/bisleri-1l.png', '/products/amul-lassi.png', '/products/jaljeera.png'],
  },
  snacks: {
    topHex: '#7C2D12',
    bgGradient: 'from-[#7C2D12] via-[#EA580C]',
    badge: 'CRUNCHY CRAVINGS',
    titleLine1: 'CHIPS, BHUJIA',
    titleLine2: '& CUP NOODLES',
    badgeColor: 'text-[#FEF08A]',
    cutouts: [
      '/products/lays-magic-masala.png',
      '/products/kurkure-masala-munch.png',
      '/products/doritos.png',
    ],
  },
  medicines: {
    topHex: '#0B534F',
    bgGradient: 'from-[#0B534F] via-[#0D9488]',
    badge: '✚ PHARMACY & WELLNESS',
    titleLine1: 'MEDICINES',
    titleLine2: '& FIRST AID',
    badgeColor: 'text-[#99F6E4]',
    compactHero: true,
    cutouts: ['/products/dolo-650.png', '/products/electral-ors.png', '/products/vicks-vaporub.png'],
  },
  electronics: {
    topHex: '#1E293B',
    bgGradient: 'from-[#1E293B] via-[#334155]',
    badge: 'POWER & CONNECTIVITY',
    titleLine1: 'CABLES, AUDIO',
    titleLine2: '& POWER BANKS',
    badgeColor: 'text-[#CBD5E1]',
    compactHero: true,
    cutouts: ['/products/powerbank.png', '/products/boat-usbc.png', '/products/earphones.png'],
  },
  'hygiene-baby': {
    topHex: '#831843',
    bgGradient: 'from-[#831843] via-[#BE185D]',
    badge: 'CARE & HYGIENE',
    titleLine1: 'SANITIZERS',
    titleLine2: '& BABY CARE',
    badgeColor: 'text-[#FBCFE8]',
    compactHero: true,
    cutouts: [
      '/products/dettol-sanitizer.png',
      '/products/pampers-diapers.png',
      '/products/wet-wipes.png',
    ],
  },
};

function CategoryIcon({ name, className }: { name: string; className?: string }) {
  switch (name) {
    case 'Droplets':
      return <Droplets className={className} />;
    case 'Cookie':
      return <Cookie className={className} />;
    case 'Pill':
      return <Pill className={className} />;
    case 'Headphones':
      return <Headphones className={className} />;
    case 'Sparkles':
      return <Sparkles className={className} />;
    default:
      return <ShoppingBag className={className} />;
  }
}

export const StoreHomeScreen: React.FC<StoreHomeScreenProps> = ({
  theme,
  user,
  journey,
  storeSettings,
  anvtCutoff,
  categories,
  products,
  cart,
  orders,
  activeTab,
  isCheckoutOpen = false,
  onTabChange,
  onAddToCart,
  onRemoveFromCart,
  onSelectProduct,
  onOpenCart,
  onOpenAccount,
  onOpenContact,
  onOrderUpdated,
  onHeaderColorChange,
  onSwitchTrain,
  onUpdateSeat,
}) => {
  const [vertical, setVertical] = useState<StoreVertical>('essentials');
  const isCafe = vertical === 'cafe';
  const storeClosed = storeSettings.is_open === false;
  // Essentials follows user's Dark/White preference (default Dark); RailQuick Cafe always light Bistro!
  const isDark = !isCafe && theme === 'dark';
  const [footerSuggestion, setFooterSuggestion] = useState('');
  const [footerSuggestSending, setFooterSuggestSending] = useState(false);
  const [footerSuggestSaved, setFooterSuggestSaved] = useState(false);
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCollection, setSelectedCollection] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const heroTouchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (isCafe || selectedCategory !== 'all' || searchQuery) return;
    const t = setInterval(() => {
      setHeroSlideIdx((i) => (i + 1) % HOME_ALL_SLIDES.length);
    }, 4500);
    return () => clearInterval(t);
  }, [isCafe, selectedCategory, searchQuery, heroSlideIdx]);

  const [vegOnly] = useState(false);
  const [freshArrivalsOpen, setFreshArrivalsOpen] = useState(false);
  const [freshDietFilter, setFreshDietFilter] = useState<'all' | 'veg' | 'bestseller' | 'under-79'>('all');
  const [freshSearchOpen, setFreshSearchOpen] = useState(false);
  const [freshSearchQuery, setFreshSearchQuery] = useState('');
  const [freshSuggesting, setFreshSuggesting] = useState(false);
  const [freshSuggestedQuery, setFreshSuggestedQuery] = useState<string | null>(null);
  const [seatModalOpen, setSeatModalOpen] = useState(false);
  const [editCoach, setEditCoach] = useState(journey.coach);
  const [editSeat, setEditSeat] = useState(journey.seatNumber);
  const [navVisible, setNavVisible] = useState(true);
  const [suggesting, setSuggesting] = useState(false);
  const [suggestedQuery, setSuggestedQuery] = useState<string | null>(null);
  const [trackingOrder, setTrackingOrder] = useState<OrderRecord | null>(null);
  const lastScrollY = useRef(0);

  useBackHandler(
    freshSearchOpen,
    () => {
      setFreshSearchOpen(false);
      setFreshSearchQuery('');
      setFreshSuggestedQuery(null);
      return true;
    },
    34
  );

  useBackHandler(
    Boolean(trackingOrder),
    () => {
      setTrackingOrder(null);
      return true;
    },
    33
  );

  useBackHandler(
    freshArrivalsOpen,
    () => {
      setFreshArrivalsOpen(false);
      setFreshSearchOpen(false);
      setFreshSearchQuery('');
      return true;
    },
    32
  );

  useBackHandler(
    seatModalOpen,
    () => {
      setSeatModalOpen(false);
      return true;
    },
    31
  );

  useBackHandler(
    Boolean(searchQuery) || selectedCategory !== 'all',
    () => {
      if (searchQuery) {
        setSearchQuery('');
        return true;
      }
      if (selectedCategory !== 'all') {
        setSelectedCategory('all');
        return true;
      }
      return false;
    },
    22
  );

  useBackHandler(
    isCafe && activeTab === 'home',
    () => {
      setVertical('essentials');
      return true;
    },
    16
  );

  const activeLiveOrders = useMemo(
    () =>
      orders.filter(
        (o) => !['delivered', 'completed', 'cancelled'].includes(String(o.status).toLowerCase())
      ),
    [orders]
  );
  const activeLiveOrder = activeLiveOrders[0] || null;
  const consolidatedSameHaltCount = activeLiveOrders.filter(
    (o) => o.train_number === activeLiveOrder?.train_number
  ).length;
  const freshArrivalProducts = useMemo(() => {
    const q = freshSearchQuery.trim().toLowerCase();
    return products
      .filter((p) => {
        if (p.mode !== 'cafe') return false;
        if (freshDietFilter === 'veg' && p.is_veg === false) return false;
        if (freshDietFilter === 'bestseller' && !p.is_featured) return false;
        if (freshDietFilter === 'under-79' && p.price > 79) return false;
        if (
          q &&
          !p.name.toLowerCase().includes(q) &&
          !p.description.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .slice(0, 14);
  }, [products, freshDietFilter, freshSearchQuery]);

  // Upcoming station / city detection for "City Special Items"
  const upcomingCityInfo = useMemo(() => {
    const timeline = journey.timeline || [];
    const nextStop = timeline.find(
      (pt) => pt.type !== 'intermediate' && (pt.status === 'upcoming' || pt.status === 'current')
    );
    const anvtStop = journey.serviceability?.anvtStopDetails;
    const rawName =
      nextStop?.stationName ||
      anvtStop?.stnName ||
      journey.destinationName ||
      'Anand Vihar (Delhi NCR)';
    const cleanCity = rawName
      .replace(/\b(TERMINAL|JN|JUNCTION|CANTT|TRM)\b/gi, '')
      .trim()
      .replace(/\b\w/g, (l) => l.toUpperCase());
    return {
      stationCode: nextStop?.stationCode || anvtStop?.stnCode || 'ANVT',
      cityLabel: cleanCity || 'Anand Vihar (Delhi)',
    };
  }, [journey]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const delta = y - lastScrollY.current;
      if (y < 36) {
        setNavVisible(true);
      } else if (delta > 8) {
        setNavVisible(false);
      } else if (delta < -6) {
        setNavVisible(true);
      }
      lastScrollY.current = y;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setNavVisible(true);
  }, [activeTab, vertical]);

  useEffect(() => {
    setEditCoach(journey.coach);
    setEditSeat(journey.seatNumber);
  }, [journey.coach, journey.seatNumber]);

  const essentialsCategories = useMemo(
    () => categories.filter((c) => (c.mode || 'essentials') === 'essentials'),
    [categories]
  );

  const allEssentials = useMemo(
    () => products.filter((p) => (p.mode || 'essentials') === 'essentials'),
    [products]
  );

  const citySpecialProducts = useMemo(
    () =>
      products.filter((p) =>
        ['soan-papdi', 'amul-lassi', 'jaljeera', 'haldiram-aloo-bhujia'].includes(p.id)
      ),
    [products]
  );

  const essentialsProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allEssentials.filter((p) => {
      const catMatch = selectedCategory === 'all' || p.category_id === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.unit.toLowerCase().includes(q) ||
        p.category_id.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [allEssentials, selectedCategory, searchQuery]);

  const cartStats = useMemo(() => {
    const list = Object.values(cart);
    const count = list.reduce((s, i) => s + i.quantity, 0);
    const total = list.reduce((s, i) => s + i.product.price * i.quantity, 0);
    const thumbs = list.slice(-3);
    return { count, total, list, thumbs };
  }, [cart]);

  const categoryPreviewItems = useMemo(() => {
    const preferredThumb: Record<string, string> = {
      'water-drinks': '/products/bisleri-1l.png',
      snacks: '/products/lays-magic-masala.png',
      medicines: '/products/dolo-650.png',
      electronics: '/products/powerbank.png',
      'hygiene-baby': '/products/pampers-diapers.png',
    };
    return essentialsCategories.map((cat) => {
      const rep = products.find((p) => p.category_id === cat.id);
      return {
        ...cat,
        image: preferredThumb[cat.id] || rep?.image_url || '/products/bisleri-1l.png',
      };
    });
  }, [essentialsCategories, products]);

  const submitProductSuggestion = async (text: string) => {
    try {
      await fetch('/api/suggest-product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: user.id,
          user_email: user.email,
          mode: vertical,
          suggestion_text: text,
          train_number: journey.trainNumber,
        }),
      });
    } catch {}
  };

  const handleEssentialSuggest = async () => {
    const q = searchQuery.trim();
    if (!q || suggesting) return;
    setSuggesting(true);
    await submitProductSuggestion(q);
    setSuggestedQuery(q);
    setSuggesting(false);
  };

  const handleFreshSuggest = async () => {
    const q = freshSearchQuery.trim();
    if (!q || freshSuggesting) return;
    setFreshSuggesting(true);
    try {
      await fetch('/api/suggest-product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: user.id,
          user_email: user.email,
          mode: 'cafe',
          suggestion_text: q,
          train_number: journey.trainNumber,
        }),
      });
    } catch {}
    setFreshSuggestedQuery(q);
    setFreshSuggesting(false);
  };

  const activeCategoryTheme = useMemo(
    () => ESSENTIALS_CATEGORY_THEMES[selectedCategory] || ESSENTIALS_CATEGORY_THEMES.all,
    [selectedCategory]
  );

  const useSlidingAll =
    activeTab === 'home' && !isCafe && selectedCategory === 'all' && !searchQuery;
  const activeSlide = HOME_ALL_SLIDES[heroSlideIdx] || HOME_ALL_SLIDES[0];

  const computedTopHex = useMemo(() => {
    if (activeTab !== 'home') {
      return isDark ? '#0C0F14' : '#FFFFFF';
    }
    if (isCafe) return '#17BA5E';
    if (storeClosed) return '#FDE28A';
    if (useSlidingAll) return activeSlide.topHex;
    return activeCategoryTheme.topHex;
  }, [activeTab, isDark, isCafe, storeClosed, useSlidingAll, activeSlide, activeCategoryTheme]);

  useEffect(() => {
    onHeaderColorChange?.(computedTopHex);
  }, [computedTopHex, onHeaderColorChange]);

  const renderEssentialCard = (product: ProductItem) => {
    const qty = cart[product.id]?.quantity || 0;
    const hasDiscount = product.mrp > product.price;

    return (
      <div
        key={product.id}
        onClick={() => onSelectProduct(product)}
        className="flex flex-col cursor-pointer active:scale-[0.98] transition-transform"
      >
        <div
          className={`relative rounded-[18px] aspect-square flex items-center justify-center p-2.5 overflow-hidden border transition-colors ${
            isDark
              ? 'bg-[#171B24] border-white/[0.06] hover:border-white/20'
              : 'bg-[#F4F6F8] border-slate-200/75 hover:border-emerald-300'
          }`}
        >
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="w-[82%] h-[82%] object-contain drop-shadow-[0_6px_12px_rgba(15,23,42,0.16)] transition-transform duration-200 hover:scale-105"
          />

          <span
            className={`absolute top-1.5 left-1.5 max-w-[82%] truncate text-[9.5px] font-extrabold px-1.5 py-0.5 rounded-md border ${
              isDark
                ? 'bg-[#0E1117]/92 text-slate-200 border-white/10'
                : 'bg-white/95 text-slate-700 border-slate-200 shadow-2xs'
            }`}
          >
            {product.unit}
          </span>

          <div
            className="absolute bottom-1.5 right-1.5 flex items-center justify-end"
            onClick={(e) => e.stopPropagation()}
          >
            {qty === 0 ? (
              <motion.button
                whileTap={{ scale: 0.94, y: 1.5 }}
                onClick={() => onAddToCart(product)}
                className="h-[27px] min-w-[52px] bg-white border-[1.5px] border-[#074B27] border-b-[3.5px] border-b-[#074B27] active:border-b-[1.5px] text-[#0F172A] hover:bg-emerald-50 font-black text-[10.5px] px-2.5 rounded-[9px] shadow-xs flex items-center justify-center cursor-pointer transition-all"
              >
                ADD
              </motion.button>
            ) : (
              <motion.div
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                className="h-[27px] min-w-[64px] flex items-center justify-between bg-[#0C831F] border border-[#075813] border-b-[3.5px] border-b-[#05450E] text-white rounded-[9px] shadow-xs overflow-hidden"
              >
                <button
                  onClick={() => onRemoveFromCart(product.id)}
                  className="h-full px-1.5 hover:bg-black/15 flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-2.5 h-2.5 stroke-[2.6]" />
                </button>
                <span className="px-1 text-[10.5px] font-black tabular-nums leading-none">
                  {qty}
                </span>
                <button
                  onClick={() => onAddToCart(product)}
                  className="h-full px-1.5 hover:bg-black/15 flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-2.5 h-2.5 stroke-[2.6]" />
                </button>
              </motion.div>
            )}
          </div>
        </div>

        <div className="mt-2 px-0.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            {product.discount_label === 'Price Drop' ? (
              <span className="bg-[#F8CB46] text-[#0F172A] text-[12px] font-black px-1.5 py-0.2 rounded">
                ₹{product.price}
              </span>
            ) : (
              <span
                className={`text-[14px] font-black ${
                  isDark ? 'text-white' : 'text-[#0F172A]'
                }`}
              >
                ₹{product.price}
              </span>
            )}
            {hasDiscount && (
              <span className="text-[11px] text-slate-400 line-through font-medium">
                ₹{product.mrp}
              </span>
            )}
          </div>

          {product.discount_label && (
            <p className="text-[10px] font-bold text-[#0C831F] mt-0.5 leading-none">
              {product.discount_label}
            </p>
          )}

          <h3
            className={`mt-1 text-[12px] font-bold leading-[1.25] line-clamp-2 min-h-[30px] ${
              isDark ? 'text-slate-100' : 'text-slate-800'
            }`}
          >
            {product.name}
          </h3>
        </div>
      </div>
    );
  };

  const renderSuggestProductCard = (subtitleText: string) => (
    <div
      className={`rounded-[24px] border p-4 space-y-3 ${
        isDark
          ? 'bg-[#141821] border-white/[0.08] shadow-sm'
          : 'bg-white border-slate-200/90 shadow-xs'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-emerald-500/12 text-[#0C831F] border border-[#0C831F]/20 flex items-center justify-center shrink-0">
          <ShoppingBag className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <p className="text-[14.5px] font-black tracking-tight leading-tight">
            Request a Product for ANVT
          </p>
          <p className="text-[11px] font-semibold text-slate-400 mt-0.5 leading-snug">
            {subtitleText}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <input
          value={footerSuggestion}
          onChange={(e) => {
            setFooterSuggestion(e.target.value);
            setFooterSuggestSaved(false);
          }}
          placeholder="Write item or brand you need onboard..."
          className={`flex-1 h-11 rounded-xl border px-3.5 text-xs font-semibold focus:outline-none focus:border-[#0C831F] ${
            isDark
              ? 'bg-[#0C0F14] border-white/15 text-white placeholder:text-slate-500'
              : 'bg-slate-50/70 border-slate-200 text-slate-900 placeholder:text-slate-400'
          }`}
        />
        <motion.button
          whileTap={{ scale: 0.96, y: 1.5 }}
          type="button"
          disabled={!footerSuggestion.trim() || footerSuggestSending}
          onClick={async () => {
            const q = footerSuggestion.trim();
            if (!q) return;
            setFooterSuggestSending(true);
            await submitProductSuggestion(q);
            setFooterSuggestSending(false);
            setFooterSuggestSaved(true);
            setFooterSuggestion('');
          }}
          className="h-11 px-4 rounded-xl bg-[#0C831F] border border-[#075813] border-b-[4px] border-b-[#05450E] active:border-b-[1.5px] text-white font-black text-xs cursor-pointer disabled:opacity-50 shrink-0"
        >
          {footerSuggestSending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : footerSuggestSaved ? (
            'Sent ✓'
          ) : (
            'Request Item'
          )}
        </motion.button>
      </div>
    </div>
  );

  // Bistro-Tactile 3D Swiggy Folder Switcher Tabs (Chunky spring press feedback)
  const renderSwiggyFolderSwitcher = () => (
    <div className="px-3.5 pt-2 pb-0 flex items-end gap-2">
      <motion.button
        whileTap={{ scale: 0.96, y: 2 }}
        transition={{ type: 'spring', stiffness: 520, damping: 24 }}
        type="button"
        onClick={() => {
          setVertical('essentials');
          setSearchQuery('');
          setSelectedCategory('all');
        }}
        className={`relative flex-1 h-[56px] flex items-center gap-2.5 pl-3.5 pr-5 cursor-pointer rounded-t-2xl transition-transform ${
          !isCafe ? 'drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]' : 'opacity-90'
        }`}
      >
        <svg
          viewBox="0 0 200 56"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <path
            d="M 0,56 L 0,14 Q 0,2 14,2 L 166,2 Q 178,2 183,12 L 200,56 Z"
            fill={!isCafe ? '#131722' : 'rgba(0,0,0,0.34)'}
            stroke={!isCafe ? '#22C55E' : 'rgba(255,255,255,0.28)'}
            strokeWidth={!isCafe ? '2.2' : '1.2'}
          />
          {!isCafe && (
            <line x1="6" y1="53" x2="194" y2="53" stroke="#0C831F" strokeWidth="3" />
          )}
        </svg>
        <div
          className={`relative z-10 w-8 h-8 rounded-xl border border-b-[3px] flex items-center justify-center shrink-0 ${
            !isCafe
              ? 'bg-[#0C831F] border-[#075813] border-b-[#04340B] text-white shadow-sm'
              : 'bg-white/15 border-white/20 border-b-black/40 text-white'
          }`}
        >
          <ShoppingBag className="w-4 h-4 stroke-[2.3]" />
        </div>
        <div className="relative z-10 text-left min-w-0">
          <span
            className={`inline-block text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded ${
              !isCafe ? 'bg-[#0C831F] text-white' : 'bg-[#2563EB] text-white'
            }`}
          >
            {journey.serviceability?.anvtStatus === 'current' ? 'Seat Delivery' : 'At ANVT'}
          </span>
          <p className="text-[12.5px] font-black leading-tight truncate mt-0.5 text-white">
            Essentials
          </p>
        </div>
      </motion.button>

      <motion.button
        whileTap={{ scale: 0.96, y: 2 }}
        transition={{ type: 'spring', stiffness: 520, damping: 24 }}
        type="button"
        onClick={() => {
          setVertical('cafe');
          setSearchQuery('');
          setSelectedCategory('all');
        }}
        className={`relative flex-1 h-[56px] flex items-center gap-2.5 pl-6 pr-3.5 cursor-pointer rounded-t-2xl transition-transform ${
          isCafe ? 'drop-shadow-[0_6px_14px_rgba(12,131,31,0.35)]' : 'opacity-90'
        }`}
      >
        <svg
          viewBox="0 0 200 56"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <path
            d="M 0,56 L 17,12 Q 22,2 34,2 L 186,2 Q 200,2 200,14 L 200,56 Z"
            fill={isCafe ? '#0C831F' : 'rgba(0,0,0,0.34)'}
            stroke={isCafe ? '#C7F938' : 'rgba(255,255,255,0.28)'}
            strokeWidth={isCafe ? '2.2' : '1.2'}
          />
          {isCafe && (
            <line x1="6" y1="53" x2="194" y2="53" stroke="#05450E" strokeWidth="3" />
          )}
        </svg>
        <div
          className={`relative z-10 w-8 h-8 rounded-xl border border-b-[3px] flex items-center justify-center shrink-0 ${
            isCafe
              ? 'bg-white border-emerald-200 border-b-emerald-400 text-[#0C831F] shadow-sm'
              : 'bg-white/15 border-white/20 border-b-black/40 text-white'
          }`}
        >
          <UtensilsCrossed className="w-4 h-4 stroke-[2.3]" />
        </div>
        <div className="relative z-10 text-left min-w-0">
          <span
            className={`inline-flex items-center gap-1 text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded ${
              storeClosed ? 'bg-amber-400 text-[#0F172A]' : 'bg-[#F8CB46] text-[#0F172A]'
            }`}
          >
            {storeClosed && <Lock className="w-2.5 h-2.5" />}
            <span>{storeClosed ? 'Closed' : 'Hot Bites'}</span>
          </span>
          <p className="text-[12.5px] font-black leading-tight truncate mt-0.5 text-white">
            RailQuick Cafe
          </p>
        </div>
      </motion.button>
    </div>
  );

  return (
    <div
      className={`min-h-dvh w-full flex flex-col relative transition-colors duration-300 ${
        activeTab === 'home' ? 'pb-0' : 'pb-32'
      } ${
        isDark ? 'bg-[#0C0F14] text-white' : 'bg-[#FFFFFF] text-[#0F172A]'
      }`}
    >
      {/* ---------------- HOME TAB HEADER (Zomato-Style Auto-Sliding Color-Shifting Backdrop / Closed Yellow / Category Themes) ---------------- */}
      {activeTab === 'home' && (() => {
        const isClosedYellow = storeClosed && !isCafe;
        const heroBadge = useSlidingAll ? activeSlide.badge : activeCategoryTheme.badge;
        const heroLine1 = useSlidingAll ? activeSlide.titleLine1 : activeCategoryTheme.titleLine1;
        const heroLine2 = useSlidingAll ? activeSlide.titleLine2 : activeCategoryTheme.titleLine2;
        const heroBadgeColor = isClosedYellow
          ? 'text-[#7C2D12]'
          : useSlidingAll
          ? activeSlide.badgeColor
          : activeCategoryTheme.badgeColor;
        const heroCutouts = useSlidingAll ? activeSlide.cutouts : activeCategoryTheme.cutouts;
        const headerGradientClass = isCafe
          ? 'bg-gradient-to-b from-[#17BA5E] via-[#0B9E4A] to-[#079948] text-white'
          : isClosedYellow
          ? 'bg-gradient-to-b from-[#FDE28A] via-[#F7CE5B] to-[#F2C341] text-[#1A1607]'
          : useSlidingAll
          ? `bg-gradient-to-b ${activeSlide.headerGradient} text-white`
          : `bg-gradient-to-b ${activeCategoryTheme.bgGradient} ${isDark ? 'to-[#0C0F14]' : 'to-[#0F2418]'} text-white`;

        return (
        <div
          className={`relative w-full overflow-hidden transition-[background-color] duration-500 ${headerGradientClass}`}
        >
          {/* Full-bleed Pre-Mounted GPU Opacity Crossfade Backdrop in Essentials All View (Zero DOM unmount bounce!) */}
          {useSlidingAll && (
            <>
              {!isClosedYellow &&
                HOME_ALL_SLIDES.map((s, idx) => (
                  <img
                    key={s.id}
                    src={s.heroImage}
                    alt=""
                    decoding="async"
                    draggable={false}
                    className={`absolute inset-0 w-full h-full object-cover pointer-events-none select-none transition-opacity duration-700 ${
                      idx === heroSlideIdx ? 'rq-hero-drift opacity-100' : 'opacity-0'
                    }`}
                  />
                ))}
              <div
                className="absolute inset-0 pointer-events-none transition-[background] duration-500"
                style={{
                  background: isClosedYellow
                    ? 'linear-gradient(180deg, rgba(253,226,138,0.96) 0%, rgba(247,206,91,0.88) 42%, rgba(28,32,20,0.45) 100%)'
                    : `linear-gradient(180deg, ${activeSlide.topHex}F2 0%, ${activeSlide.topHex}A6 30%, ${activeSlide.topHex}33 62%, rgba(4,16,10,0.42) 100%)`,
                }}
              />
            </>
          )}
          {!useSlidingAll && !isCafe && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: isClosedYellow
                  ? 'linear-gradient(180deg, rgba(253,226,138,0.96) 0%, rgba(247,206,91,0.86) 55%, rgba(242,195,65,0.92) 100%)'
                  : 'linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.02) 34%, rgba(0,0,0,0.28) 100%)',
              }}
            />
          )}

          {/* Top Bar: Zero flex-wrap so countdown text ticks never shift vertical height */}
          <div className="relative z-20 px-4 pt-4 pb-1">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                {isCafe && (
                  <div className="w-10 h-10 rounded-xl bg-[#16191D] border border-white/15 text-white flex flex-col items-center justify-center shrink-0 shadow-xs mt-0.5">
                    <span className="text-[11px] font-black leading-none tracking-tight text-[#C7F938]">
                      ANVT
                    </span>
                    <span className="text-[7.5px] font-extrabold uppercase tracking-wider mt-0.5 text-white/90">
                      HALT
                    </span>
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 whitespace-nowrap overflow-hidden h-[20px]">
                    <p
                      className={`text-[10.5px] font-black tracking-wide shrink-0 ${
                        isClosedYellow ? 'text-[#46380B]' : 'text-emerald-200'
                      }`}
                    >
                      {isCafe
                        ? 'DELIVER AT ANVT'
                        : isClosedYellow
                        ? 'Due to excess demand'
                        : 'RailQuick in'}
                    </p>
                    {!isClosedYellow &&
                      anvtCutoff?.hasValidEta &&
                      anvtCutoff.formattedCountdown &&
                      journey.serviceability?.anvtStatus !== 'current' && (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-extrabold tabular-nums border shrink-0 ${
                            anvtCutoff.isOrderingClosed
                              ? 'bg-amber-400/20 border-amber-300/40 text-amber-200'
                              : 'bg-black/30 border-white/15 text-emerald-100'
                          }`}
                        >
                          <Clock className="w-2.5 h-2.5 shrink-0" />
                          <span>
                            {anvtCutoff.hasPassedAnvt
                              ? 'Departed ANVT'
                              : anvtCutoff.isOriginAnvt
                              ? `Departs ${anvtCutoff.formattedCountdown}`
                              : `ANVT in ${anvtCutoff.formattedCountdown}`}
                          </span>
                        </span>
                      )}
                  </div>

                  {isClosedYellow ? (
                    <div className="flex items-center gap-2 mt-0.5">
                      <h1 className="text-[20px] font-black tracking-tight text-[#1A1607] leading-tight truncate">
                        Currently unavailable
                      </h1>
                      <span className="w-5 h-5 rounded-full bg-[#D11A3A] text-white flex items-center justify-center shrink-0 shadow-2xs">
                        <svg
                          viewBox="0 0 16 16"
                          className="w-3 h-3"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                        >
                          <path
                            d="M2.5 11.5 L6.5 7.5 L9 9.5 L13.5 4.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M10.5 4.5 H13.5 V7.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                    </div>
                  ) : (
                    <h1 className="text-[19.5px] font-extrabold tracking-tight text-white leading-tight truncate mt-0.5">
                      {journey.trainName}
                    </h1>
                  )}

                  <button
                    onClick={() => setSeatModalOpen(true)}
                    className={`mt-0.5 flex items-center gap-1 text-[12px] font-semibold cursor-pointer ${
                      isClosedYellow
                        ? 'text-[#46380B] hover:text-[#1A1607]'
                        : 'text-white/90 hover:text-white'
                    }`}
                  >
                    <span className="truncate">
                      #{journey.trainNumber} • Coach {journey.coach.replace(/^Coach\s*/i, '')}, Seat{' '}
                      {journey.seatNumber}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 opacity-80 shrink-0" />
                  </button>
                </div>
              </div>

              <button
                onClick={onOpenAccount}
                className={`w-9 h-9 rounded-full bg-white/95 overflow-hidden flex items-center justify-center shrink-0 mt-0.5 cursor-pointer shadow-sm border ${
                  isClosedYellow ? 'border-[#C7A132]/50' : 'border-white/40'
                }`}
                title="Your Account"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <UserIcon className="w-4 h-4 text-slate-800" />
                )}
              </button>
            </div>

            {/* Search Row: Ultra-transparent glass in Essentials; crisp white on Closed/Cafe */}
            <div className="mt-3 flex items-center gap-2">
              <div
                className={`flex-1 flex items-center gap-2.5 rounded-2xl px-3.5 h-[44px] transition-colors ${
                  isCafe
                    ? 'bg-white border-[1.5px] border-[#0F172A] text-[#0F172A] shadow-sm'
                    : isClosedYellow
                    ? 'bg-white/90 border border-[#D4AF37]/70 text-[#1A1607] shadow-2xs focus-within:border-[#B68F1E]'
                    : 'bg-white/[0.06] backdrop-blur-[6px] border border-white/30 text-white focus-within:border-white/60'
                }`}
              >
                <Search
                  className={`w-4 h-4 shrink-0 ${
                    isCafe ? 'text-slate-600' : isClosedYellow ? 'text-[#5E4C14]' : 'text-white/90'
                  }`}
                />
                <TypingSearchField
                  isCafe={isCafe}
                  isClosedYellow={isClosedYellow}
                  searchQuery={searchQuery}
                  onChange={setSearchQuery}
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="p-1 opacity-75 hover:opacity-100 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {isCafe && (
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setFreshArrivalsOpen(true)}
                  className="h-[44px] px-2.5 rounded-2xl bg-gradient-to-r from-[#FEF9C3] via-[#ECFCCB] to-[#DCFCE7] border-[1.5px] border-[#15803D]/70 border-b-[3px] border-b-[#065F46] flex items-center gap-1.5 shrink-0 cursor-pointer shadow-xs"
                >
                  <div className="text-left leading-none">
                    <span className="block text-[8.5px] font-black uppercase tracking-wider text-[#15803D]">
                      NEW
                    </span>
                    <span className="block text-[10.5px] font-black uppercase tracking-tight text-[#064E3B] mt-0.5">
                      ARRIVALS
                    </span>
                  </div>
                  <span className="w-4 h-4 rounded-full bg-[#15803D] text-white flex items-center justify-center shrink-0">
                    <ChevronRight className="w-3 h-3" />
                  </span>
                </motion.button>
              )}
            </div>
          </div>

          {/* Classic Restored Swiggy Folder Tabs cleanly integrated inside Header */}
          <div className="relative z-20">{renderSwiggyFolderSwitcher()}</div>

          {/* GPU Horizontal Slide Carousel — Fixed 152px Height, Zero Vertical Layout Bounce! */}
          {!isCafe && !searchQuery && (
            <div
              onTouchStart={(e) => {
                heroTouchStartX.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (!useSlidingAll || heroTouchStartX.current === null) return;
                const endX = e.changedTouches[0]?.clientX ?? heroTouchStartX.current;
                const deltaX = endX - heroTouchStartX.current;
                heroTouchStartX.current = null;
                if (deltaX < -32) {
                  setHeroSlideIdx((i) => (i + 1) % HOME_ALL_SLIDES.length);
                } else if (deltaX > 32) {
                  setHeroSlideIdx((i) => (i - 1 + HOME_ALL_SLIDES.length) % HOME_ALL_SLIDES.length);
                }
              }}
              className="relative z-10 h-[152px] shrink-0 overflow-hidden select-none touch-pan-y"
            >
              {useSlidingAll ? (
                <div
                  className="flex w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
                  style={{ transform: `translate3d(-${heroSlideIdx * 100}%, 0, 0)` }}
                >
                  {HOME_ALL_SLIDES.map((s) => (
                    <div
                      key={s.id}
                      className="w-full h-full shrink-0 flex items-center justify-between px-5 pb-6"
                    >
                      <div className="max-w-[58%]">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest ${s.badgeColor}`}
                        >
                          {s.badge}
                        </span>
                        <h2 className="mt-1 text-[19px] font-black tracking-tight leading-[1.08] line-clamp-2 text-white drop-shadow-sm">
                          {s.titleLine1}
                          <br />
                          {s.titleLine2}
                        </h2>
                      </div>

                      <div className="w-[42%] pr-1 flex items-center justify-end -space-x-2 pointer-events-none">
                        <img loading="lazy" decoding="async"
                          src={s.cutouts[0]}
                          alt=""
                          className="h-[78px] max-w-[66px] object-contain -rotate-6 drop-shadow-[0_12px_18px_rgba(0,0,0,0.4)]"
                        />
                        <img loading="lazy" decoding="async"
                          src={s.cutouts[1]}
                          alt=""
                          className="h-[72px] max-w-[62px] object-contain rotate-6 drop-shadow-[0_12px_18px_rgba(0,0,0,0.4)]"
                        />
                        <img loading="lazy" decoding="async"
                          src={s.cutouts[2]}
                          alt=""
                          className="h-[66px] max-w-[58px] object-contain rotate-12 drop-shadow-[0_12px_18px_rgba(0,0,0,0.4)]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="w-full h-full flex items-center justify-between px-5 pb-6">
                  <div className="max-w-[58%]">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest ${heroBadgeColor}`}
                    >
                      {heroBadge}
                    </span>
                    <h2
                      className={`mt-1 text-[19px] font-black tracking-tight leading-[1.08] line-clamp-2 ${
                        isClosedYellow ? 'text-[#1A1607]' : 'text-white drop-shadow-sm'
                      }`}
                    >
                      {heroLine1}
                      <br />
                      {heroLine2}
                    </h2>
                  </div>

                  <div className="w-[42%] pr-1 flex items-center justify-end -space-x-2 pointer-events-none">
                    <img
                      src={heroCutouts[0]}
                      alt=""
                      className="h-[78px] max-w-[66px] object-contain -rotate-6 drop-shadow-[0_12px_18px_rgba(0,0,0,0.4)]"
                    />
                    <img
                      src={heroCutouts[1]}
                      alt=""
                      className="h-[72px] max-w-[62px] object-contain rotate-6 drop-shadow-[0_12px_18px_rgba(0,0,0,0.4)]"
                    />
                    <img
                      src={heroCutouts[2]}
                      alt=""
                      className="h-[66px] max-w-[58px] object-contain rotate-12 drop-shadow-[0_12px_18px_rgba(0,0,0,0.4)]"
                    />
                  </div>
                </div>
              )}

              {/* Centered Bottom Pagination Dots inside All Hero */}
              {useSlidingAll && (
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/25 backdrop-blur-xs">
                  {HOME_ALL_SLIDES.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setHeroSlideIdx(idx)}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        idx === heroSlideIdx ? 'w-5 bg-[#F8CB46]' : 'w-1.5 bg-white/55'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        );
      })()}

      {/* Refined 15-Min Cutoff Strip (Unavailable notice now lives inside Top Header matching Blinkit!) */}
      {!storeClosed && anvtCutoff?.isOrderingClosed ? (
        <div
          className={`mx-3.5 mt-3 rounded-2xl px-3.5 py-2.5 border flex items-center justify-between gap-2.5 ${
            isDark
              ? 'bg-[#1D1912] border-amber-400/25 text-amber-100'
              : 'bg-amber-50 border-amber-200 text-amber-950'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[12px] font-black leading-tight">
                {anvtCutoff.hasPassedAnvt ? 'Train has departed ANVT' : 'ANVT Halt Approach'}
              </p>
              <p className="text-[10.5px] font-semibold opacity-80 truncate mt-0.5">
                {anvtCutoff.hasPassedAnvt
                  ? 'Ordering paused after station departure'
                  : 'Orders close 15 mins prior to ANVT halt for coach prep'}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {/* ---------------- ORDERS TAB CLEAN HEADER (NO RailQuick in / NO Switcher!) ---------------- */}
      {activeTab === 'orders' && (
        <div
          className={`sticky top-0 z-30 px-4 py-4 border-b ${
            isDark
              ? 'bg-[#0C0F14]/95 border-white/[0.06]'
              : 'bg-white/95 border-slate-200/80'
          } backdrop-blur-md flex items-center justify-between`}
        >
          <h1 className="text-[20px] font-black tracking-tight">Your Train Orders</h1>
          <button
            onClick={onOpenAccount}
            className={`w-9 h-9 rounded-full border overflow-hidden flex items-center justify-center cursor-pointer ${
              isDark ? 'bg-[#171B24] border-white/15' : 'bg-slate-100 border-slate-200'
            }`}
          >
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <UserIcon className="w-4 h-4" />
            )}
          </button>
        </div>
      )}

      {/* ---------------- CATEGORIES TAB CLEAN HEADER (NO Search Bar!) ---------------- */}
      {activeTab === 'categories' && (
        <div
          className={`sticky top-0 z-30 px-4 py-4 border-b ${
            isDark
              ? 'bg-[#0C0F14]/95 border-white/[0.06]'
              : 'bg-white/95 border-slate-200/80'
          } backdrop-blur-md flex items-center justify-between`}
        >
          <div>
            <h1 className="text-[20px] font-black tracking-tight">
              {isCafe ? 'Cafe Categories' : 'All Categories'}
            </h1>
            <p className="text-xs text-slate-400 font-medium">
              {isCafe ? 'Fresh kitchen bites & brews' : 'Drinks, snacks, meds & travel kits'}
            </p>
          </div>
          <button
            onClick={onOpenAccount}
            className={`w-9 h-9 rounded-full border overflow-hidden flex items-center justify-center cursor-pointer ${
              isDark ? 'bg-[#171B24] border-white/15' : 'bg-slate-100 border-slate-200'
            }`}
          >
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <UserIcon className="w-4 h-4" />
            )}
          </button>
        </div>
      )}

      {/* ---------------- MAIN TAB CONTENT (No mode="wait" exit collapse!) ---------------- */}
      <div>
        {activeTab === 'home' && isCafe && storeClosed && (
          <div className="px-4 py-8">
            <CafeClosedCard
              actionLabel="Browse Essentials"
              onAction={() => setVertical('essentials')}
            />
          </div>
        )}

        {activeTab === 'home' && isCafe && !storeClosed && (
          <CafeView
            key="cafe-home"
            theme="light"
            categories={categories}
            products={products}
            cart={cart}
            searchQuery={searchQuery}
            vegOnly={vegOnly}
            hasCartItems={cartStats.count > 0}
            hasLiveOrderBanner={Boolean(activeLiveOrder)}
            navVisible={navVisible}
            onAddToCart={onAddToCart}
            onRemoveFromCart={onRemoveFromCart}
            onSelectProduct={onSelectProduct}
            onSuggestProduct={submitProductSuggestion}
          />
        )}

        {activeTab === 'home' && !isCafe && (
          <div className="w-full">
            {!searchQuery && (
              <>
                {/* Persistent Travel Essentials Strip (Clean Neutral All Chip — NO bright green highlight!) */}
                <div className="px-4 pt-3 pb-1">
                  <div className="flex items-center justify-between mb-3">
                    <h2
                      className={`text-[17px] font-black tracking-tight ${
                        isDark ? 'text-white' : 'text-[#0F172A]'
                      }`}
                    >
                      Shop Categories
                    </h2>
                    <button
                      onClick={() => onTabChange('categories')}
                      className="text-xs font-extrabold text-[#0C831F] cursor-pointer"
                    >
                      See all →
                    </button>
                  </div>

                  <div className="flex items-start gap-2.5 overflow-x-auto no-scrollbar pb-1">
                    {/* Contained "All" 2×2 Product Collage (Clean Tactile Card) */}
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('all')}
                      className="shrink-0 w-[70px] flex flex-col items-center text-center cursor-pointer active:scale-95 transition-transform"
                    >
                      <div
                        className={`w-[66px] h-[66px] rounded-[20px] grid grid-cols-2 grid-rows-2 gap-1 p-2 overflow-hidden transition-all border ${
                          selectedCategory === 'all'
                            ? isDark
                              ? 'bg-[#222936] border-2 border-[#4ADE80] border-b-[4px] border-b-[#16A34A] shadow-[0_6px_14px_rgba(0,0,0,0.45)]'
                              : 'bg-white border-2 border-[#0C831F] border-b-[4px] border-b-[#075813] shadow-[0_6px_14px_rgba(12,131,31,0.14)]'
                            : isDark
                            ? 'bg-gradient-to-b from-[#252C3D] to-[#171C26] border-white/15 border-b-[3px] border-b-black/40 shadow-[0_4px_12px_rgba(0,0,0,0.3)]'
                            : 'bg-[#F4F7FA] border-slate-200/90 border-b-[3px] border-b-slate-300 shadow-[0_2px_8px_rgba(15,23,42,0.04)]'
                        }`}
                      >
                        <div className={`w-full h-full flex items-center justify-center overflow-hidden ${isDark ? 'rounded-md bg-white/95 p-0.5' : ''}`}>
                          <img loading="lazy" decoding="async"
                            src="/products/lays-magic-masala.png"
                            alt=""
                            className="max-w-full max-h-full object-contain"
                          />
                        </div>
                        <div className={`w-full h-full flex items-center justify-center overflow-hidden ${isDark ? 'rounded-md bg-white/95 p-0.5' : ''}`}>
                          <img loading="lazy" decoding="async"
                            src="/products/dairy-milk.png"
                            alt=""
                            className="max-w-full max-h-full object-contain"
                          />
                        </div>
                        <div className={`w-full h-full flex items-center justify-center overflow-hidden ${isDark ? 'rounded-md bg-white/95 p-0.5' : ''}`}>
                          <img loading="lazy" decoding="async"
                            src="/products/maggi-cuppa.png"
                            alt=""
                            className="max-w-full max-h-full object-contain"
                          />
                        </div>
                        <div className={`w-full h-full flex items-center justify-center overflow-hidden ${isDark ? 'rounded-md bg-white/95 p-0.5' : ''}`}>
                          <img loading="lazy" decoding="async"
                            src="/products/dolo-650.png"
                            alt=""
                            className="max-w-full max-h-full object-contain"
                          />
                        </div>
                      </div>
                      <span
                        className={`mt-1.5 h-[28px] flex items-start justify-center text-[10.5px] leading-[1.2] ${
                          selectedCategory === 'all'
                            ? isDark
                              ? 'font-black text-white'
                              : 'font-black text-slate-900'
                            : isDark
                            ? 'font-bold text-slate-300'
                            : 'font-bold text-slate-700'
                        }`}
                      >
                        All
                      </span>
                    </button>

                    {categoryPreviewItems.map((cat) => {
                      const active = selectedCategory === cat.id;
                      const catTintLight: Record<string, string> = {
                        'water-drinks': 'bg-[#EBF6FD]',
                        snacks: 'bg-[#FEF3E6]',
                        medicines: 'bg-[#E7F8F5]',
                        electronics: 'bg-[#EEF2F6]',
                        'hygiene-baby': 'bg-[#FCEEF4]',
                      };
                      const catTintDark: Record<string, string> = {
                        'water-drinks': 'bg-gradient-to-b from-[#16364D] to-[#111C28]',
                        snacks: 'bg-gradient-to-b from-[#3E2412] to-[#1C1616]',
                        medicines: 'bg-gradient-to-b from-[#133834] to-[#111B20]',
                        electronics: 'bg-gradient-to-b from-[#273042] to-[#171C26]',
                        'hygiene-baby': 'bg-gradient-to-b from-[#3E1C2D] to-[#1A1620]',
                      };
                      return (
                        <button
                          type="button"
                          key={cat.id}
                          onClick={() => setSelectedCategory(cat.id)}
                          className="shrink-0 w-[70px] flex flex-col items-center text-center cursor-pointer active:scale-95 transition-transform"
                        >
                          <div
                            className={`w-[66px] h-[66px] rounded-[20px] flex items-center justify-center p-2 overflow-hidden transition-all border relative ${
                              active
                                ? isDark
                                  ? 'bg-[#0C831F]/28 border-2 border-[#22C55E] border-b-[4px] border-b-[#16A34A] shadow-[0_6px_16px_rgba(34,197,94,0.24)]'
                                  : 'bg-[#E9FAEE] border-2 border-[#0C831F] border-b-[4px] border-b-[#075813] shadow-[0_6px_14px_rgba(12,131,31,0.14)]'
                                : isDark
                                ? `${catTintDark[cat.id] || 'bg-[#1D2330]'} border-white/15 border-b-[3px] border-b-black/40 shadow-[0_4px_12px_rgba(0,0,0,0.28)]`
                                : `${catTintLight[cat.id] || 'bg-[#F4F7FA]'} border-slate-200/90 border-b-[3px] border-b-slate-300 shadow-[0_2px_8px_rgba(15,23,42,0.04)]`
                            }`}
                          >
                            {isDark && (
                              <span className="pointer-events-none absolute inset-2 rounded-full bg-white/12 blur-[4px]" />
                            )}
                            <img loading="lazy" decoding="async"
                              src={cat.image}
                              alt={cat.name}
                              className="relative z-10 max-w-[84%] max-h-[84%] object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.22)]"
                            />
                          </div>
                          <span
                            className={`mt-1.5 h-[28px] flex items-start justify-center text-[10.5px] leading-[1.2] line-clamp-2 ${
                              active
                                ? isDark
                                  ? 'font-black text-[#4ADE80]'
                                  : 'font-black text-[#0C831F]'
                                : isDark
                                ? 'font-bold text-slate-300'
                                : 'font-bold text-slate-700'
                            }`}
                          >
                            {cat.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* Products Flow: Empty Search -> Suggest Us | 'all' -> Products FIRST -> Well-Designed City Specials -> Abundant Products (ZERO category pill clutter / NO "See all water" buttons everywhere!) */}
            {essentialsProducts.length === 0 ? (
              <div className="px-3.5 pt-5">
                <div className="space-y-6">
                  <div
                    className={`py-6 px-4 rounded-3xl border text-center space-y-3 ${
                      isDark
                        ? 'bg-[#161A22] border-white/[0.08]'
                        : 'bg-[#F8FAFC] border-slate-200'
                    }`}
                  >
                    <p className="text-sm font-extrabold">
                      Didn&apos;t find &ldquo;{searchQuery}&rdquo;? Tell us!
                    </p>
                    <p className="text-xs text-slate-500">
                      Let us know what you need on the train and we&apos;ll stock it at ANVT.
                    </p>
                    {searchQuery.trim() && (
                      <div>
                        {suggestedQuery === searchQuery.trim() ? (
                          <div className="inline-flex items-center gap-1.5 bg-emerald-500/15 text-[#0C831F] px-4 py-2 rounded-xl text-xs font-extrabold">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Suggested &ldquo;{suggestedQuery}&rdquo; — saved!</span>
                          </div>
                        ) : (
                          <motion.button
                            whileTap={{ scale: 0.96 }}
                            onClick={handleEssentialSuggest}
                            disabled={suggesting}
                            className="inline-flex items-center gap-2 bg-[#0C831F] border-b-[4px] border-[#064E11] text-white px-5 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-60"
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
                    <h3 className="text-[15px] font-black mb-3">Shop other items</h3>
                    <div className="grid grid-cols-3 gap-x-2.5 gap-y-5">
                      {allEssentials.slice(0, 9).map(renderEssentialCard)}
                    </div>
                  </div>
                </div>
              </div>
            ) : selectedCategory === 'all' && !searchQuery ? (
              <div className="pt-4 space-y-6">
                {/* 1. Top Travel Picks Showcase */}
                <div className="px-3.5">
                  <div className="flex items-center justify-between mb-3 px-0.5">
                    <h2 className="text-[16.5px] font-black tracking-tight">Top Travel Picks</h2>
                    <span className="text-[11px] font-bold text-[#0C831F] bg-emerald-500/10 px-2 py-0.5 rounded-full">
                      Fast berth drop
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-x-2.5 gap-y-4">
                    {allEssentials.slice(0, 3).map(renderEssentialCard)}
                  </div>
                </div>

                {/* Elevated Why Choose RailQuick Assurance Block */}
                <div className="px-3.5">
                  <div
                    className={`rounded-[22px] border p-3.5 space-y-3 ${
                      isDark
                        ? 'bg-[#121721] border-white/[0.08]'
                        : 'bg-white border-slate-200/90 shadow-2xs'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[13.5px] font-black tracking-tight leading-none">
                          Why Choose RailQuick
                        </p>
                        <p className="text-[10.5px] font-semibold text-slate-400 mt-1">
                          Dedicated ANVT station inventory • Verified coach delivery
                        </p>
                      </div>
                      <span className="w-7 h-7 rounded-xl bg-[#0C831F]/12 text-[#0C831F] flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-4 h-4" />
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {[
                        {
                          Icon: ShieldCheck,
                          title: 'MRP & Sealed',
                          sub: 'Fresh authentic stock',
                          accent: 'text-[#0C831F] bg-emerald-500/12',
                        },
                        {
                          Icon: TrainFront,
                          title: 'Berth Handoff',
                          sub: 'Direct inside coach',
                          accent: 'text-sky-600 bg-sky-500/12',
                        },
                        {
                          Icon: Clock,
                          title: 'Instant Cancel',
                          sub: '10-min full refund',
                          accent: 'text-amber-600 bg-amber-500/12',
                        },
                      ].map(({ Icon, title, sub, accent }) => (
                        <div
                          key={title}
                          className={`rounded-2xl border p-2.5 flex flex-col items-start gap-1.5 ${
                            isDark
                              ? 'bg-[#0C0F14] border-white/[0.06]'
                              : 'bg-[#F8FAFC] border-slate-200/80'
                          }`}
                        >
                          <div className={`w-7 h-7 rounded-xl flex items-center justify-center ${accent}`}>
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <div className="leading-tight">
                            <p className="text-[11px] font-black">{title}</p>
                            <p className="text-[9.5px] font-semibold text-slate-400">{sub}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 2. Passenger Favorites */}
                {allEssentials.length > 3 && (
                  <div className="px-3.5">
                    <div className="flex items-center justify-between mb-3 px-0.5 gap-2">
                      <div className="min-w-0">
                        <h2 className="text-[16px] font-black tracking-tight truncate">
                          Passenger Favorites
                        </h2>
                        <p className="text-[11px] font-semibold text-slate-400 truncate">
                          Popular picks on #{journey.trainNumber}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-x-2.5 gap-y-5">
                      {allEssentials.slice(3, 9).map(renderEssentialCard)}
                    </div>
                  </div>
                )}

                {/* 3. Clean Editorial City Special Items (No glowing gradient; Next: station beside heading!) */}
                {citySpecialProducts.length > 0 && (
                  <div className="px-3.5">
                    <div
                      className={`rounded-[22px] p-4 border ${
                        isDark
                          ? 'bg-[#171B24] border-white/10 text-white'
                          : 'bg-[#FAF7F2] border-amber-200/80 text-[#0F172A]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="min-w-0">
                          <h3 className="text-[16.5px] font-black tracking-tight leading-tight">
                            City Special Items
                          </h3>
                          <p
                            className={`text-[11px] font-semibold mt-0.5 truncate ${
                              isDark ? 'text-slate-400' : 'text-slate-600'
                            }`}
                          >
                            {upcomingCityInfo.cityLabel} regional classics
                          </p>
                        </div>
                        <span
                          className={`shrink-0 inline-flex items-center gap-1 text-[10.5px] font-black px-2.5 py-1 rounded-full border ${
                            isDark
                              ? 'bg-white/10 border-white/15 text-amber-300'
                              : 'bg-white border-amber-300/80 text-amber-800 shadow-2xs'
                          }`}
                        >
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span>Next: {upcomingCityInfo.stationCode}</span>
                        </span>
                      </div>

                      <div className="relative z-10 flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                        {citySpecialProducts.map((item) => {
                          const qty = cart[item.id]?.quantity || 0;
                          const hasDiscount = item.mrp > item.price;
                          return (
                            <div
                              key={item.id}
                              onClick={() => onSelectProduct(item)}
                              className={`shrink-0 w-[136px] rounded-2xl p-2 cursor-pointer flex flex-col justify-between shadow-md border ${
                                isDark
                                  ? 'bg-[#211009]/95 border-amber-500/30 text-white'
                                  : 'bg-[#FFFDF9] border-amber-200/90 text-[#0F172A]'
                              }`}
                            >
                              <div
                                className={`relative h-[86px] rounded-xl flex items-center justify-center p-1.5 ${
                                  isDark ? 'bg-white/95' : 'bg-[#FEF7ED]'
                                }`}
                              >
                                <img loading="lazy" decoding="async"
                                  src={item.image_url}
                                  alt={item.name}
                                  className="h-full w-full object-contain drop-shadow-[0_4px_8px_rgba(15,23,42,0.16)]"
                                />
                                <span
                                  className={`absolute top-1 left-1 max-w-[85%] truncate text-[9px] font-extrabold px-1.5 py-0.2 rounded border ${
                                    isDark
                                      ? 'bg-[#211009] text-amber-200 border-amber-500/30'
                                      : 'bg-white text-amber-900 border-amber-200'
                                  }`}
                                >
                                  {item.unit}
                                </span>
                              </div>

                              <div className="mt-1.5 px-0.5">
                                <p className="text-[11.5px] font-extrabold line-clamp-2 leading-tight min-h-[28px]">
                                  {item.name}
                                </p>
                                <div
                                  className="mt-1.5 flex items-center justify-between gap-1 h-[28px]"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <div className="flex items-baseline gap-1 min-w-0">
                                    <span className="text-[13px] font-black text-[#D97706]">
                                      ₹{item.price}
                                    </span>
                                    {hasDiscount && (
                                      <span className="text-[10px] text-slate-400 line-through">
                                        ₹{item.mrp}
                                      </span>
                                    )}
                                  </div>

                                  {qty === 0 ? (
                                    <button
                                      onClick={() => onAddToCart(item)}
                                      className="h-[26px] min-w-[46px] bg-white border-[1.5px] border-[#074B27] border-b-[3.5px] border-b-[#074B27] active:border-b-[1.5px] text-[#0F172A] text-[10px] font-black px-2 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
                                    >
                                      ADD
                                    </button>
                                  ) : (
                                    <div className="h-[26px] min-w-[58px] flex items-center justify-between bg-[#0C831F] border border-[#075813] border-b-[3.5px] border-[#05450E] text-white rounded-lg overflow-hidden shrink-0">
                                      <button
                                        onClick={() => onRemoveFromCart(item.id)}
                                        className="h-full px-1.5 flex items-center justify-center cursor-pointer"
                                      >
                                        <Minus className="w-2.5 h-2.5" />
                                      </button>
                                      <span className="px-1 text-[10px] font-black tabular-nums leading-none">
                                        {qty}
                                      </span>
                                      <button
                                        onClick={() => onAddToCart(item)}
                                        className="h-full px-1.5 flex items-center justify-center cursor-pointer"
                                      >
                                        <Plus className="w-2.5 h-2.5" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* 4. Blinkit-Style Indigo Bento Featured Collections Showcase */}
                <div className="px-3.5">
                  <div className="rounded-[26px] bg-gradient-to-b from-[#2E629C] via-[#3A75B4] to-[#27558A] text-white p-3.5 shadow-[0_14px_30px_rgba(39,85,138,0.28)] overflow-hidden">
                    <div className="flex items-center justify-between mb-2.5 px-1">
                      <div>
                        <p className="text-[9.5px] font-black uppercase tracking-[0.18em] text-[#BAE6FD]">
                          JOURNEY COLLECTIONS
                        </p>
                        <h2 className="text-[16px] font-black tracking-tight leading-tight">
                          Curated Travel Deals
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => onTabChange('categories')}
                        className="text-[11px] font-extrabold text-[#F8CB46] cursor-pointer"
                      >
                        Explore →
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {/* Left Tall Feature Card (Row-Span-2) */}
                      <button
                        type="button"
                        onClick={() => {
                          const pb = allEssentials.find((p) => p.id === 'powerbank');
                          if (pb) onSelectProduct(pb);
                          else setSelectedCategory('electronics');
                        }}
                        className="row-span-2 rounded-2xl bg-[#4B89CC]/85 hover:bg-[#5293D8] border border-white/15 p-2.5 flex flex-col justify-between items-center text-center cursor-pointer active:scale-[0.97] transition-all"
                      >
                        <div>
                          <p className="text-[12.5px] font-black leading-tight text-white">
                            Power Deal
                          </p>
                          <div className="mt-1.5 inline-block px-2 py-0.5 rounded bg-[#1E3A5F] text-[10px] font-bold text-slate-300 line-through">
                            ₹1299
                          </div>
                          <div className="mt-1 px-2.5 py-0.5 rounded-md bg-[#F8CB46] text-[#0F172A] text-[13px] font-black shadow-2xs">
                            ₹699
                          </div>
                          <p className="mt-1 text-[10.5px] font-bold text-white/95">Powerbank</p>
                        </div>
                        <img loading="lazy" decoding="async"
                          src="/products/powerbank.png"
                          alt="Powerbank"
                          className="w-16 h-16 object-contain drop-shadow-md mt-2"
                        />
                      </button>

                      {/* 2x2 Category Deal Mini-Tiles */}
                      {[
                        {
                          catId: 'medicines',
                          pill: 'Quick Relief',
                          title: 'Health & Wellness',
                          imgs: ['/products/dolo-650.png', '/products/vicks-vaporub.png'],
                        },
                        {
                          catId: 'snacks',
                          pill: 'Best Value',
                          title: 'Food & Crunch',
                          imgs: ['/products/lays-magic-masala.png', '/products/maggi-cuppa.png'],
                        },
                        {
                          catId: 'water-drinks',
                          pill: 'Chilled',
                          title: 'Water & Drinks',
                          imgs: ['/products/bisleri-1l.png', '/products/amul-kool.png'],
                        },
                        {
                          catId: 'electronics',
                          pill: 'Must Carry',
                          title: 'Cables & Audio',
                          imgs: ['/products/boat-usbc.png', '/products/earphones.png'],
                        },
                      ].map((tile) => (
                        <button
                          key={tile.catId}
                          type="button"
                          onClick={() =>
                            setSelectedCollection((prev) =>
                              prev === tile.catId ? null : tile.catId
                            )
                          }
                          className={`rounded-2xl border p-2 flex flex-col items-center justify-between text-center cursor-pointer active:scale-[0.97] transition-all ${
                            selectedCollection === tile.catId
                              ? 'bg-white text-[#1E3A5F] border-white ring-2 ring-[#F8CB46] shadow-md'
                              : 'bg-[#4B89CC]/85 hover:bg-[#5293D8] border-white/15 text-white'
                          }`}
                        >
                          <span className="px-1.5 py-0.5 rounded bg-[#F8CB46] text-[#0F172A] text-[8.5px] font-black uppercase tracking-tight">
                            {tile.pill}
                          </span>
                          <p
                            className={`mt-1 text-[10.5px] font-black leading-tight line-clamp-2 ${
                              selectedCollection === tile.catId ? 'text-[#1E3A5F]' : 'text-white'
                            }`}
                          >
                            {tile.title}
                          </p>
                          <div className="mt-1.5 flex items-center justify-center -space-x-1.5 h-10">
                            {tile.imgs.map((img) => (
                              <img loading="lazy" decoding="async"
                                key={img}
                                src={img}
                                alt=""
                                className="h-9 w-9 object-contain drop-shadow-sm"
                              />
                            ))}
                          </div>
                        </button>
                      ))}
                    </div>

                    {/* Inline Collection Shelf right inside Journey Collections when tapped */}
                    {selectedCollection && (
                      <div className="mt-3 rounded-2xl bg-white text-[#0F172A] p-3 shadow-lg space-y-2.5">
                        <div className="flex items-center justify-between">
                          <p className="text-[12.5px] font-black tracking-tight">
                            {essentialsCategories.find((c) => c.id === selectedCollection)?.name ||
                              'Collection Picks'}
                          </p>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const targetCat = selectedCollection;
                                setSelectedCollection(null);
                                setSelectedCategory(targetCat);
                              }}
                              className="text-[11px] font-black text-[#0C831F] cursor-pointer"
                            >
                              Full category →
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedCollection(null)}
                              className="w-6 h-6 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {allEssentials
                            .filter((p) => p.category_id === selectedCollection)
                            .slice(0, 3)
                            .map((item) => {
                              const qty = cart[item.id]?.quantity || 0;
                              return (
                                <div
                                  key={item.id}
                                  onClick={() => onSelectProduct(item)}
                                  className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-2 flex flex-col justify-between cursor-pointer"
                                >
                                  <div className="h-14 flex items-center justify-center">
                                    <img loading="lazy" decoding="async"
                                      src={item.image_url}
                                      alt={item.name}
                                      className="max-h-full max-w-full object-contain"
                                    />
                                  </div>
                                  <p className="mt-1 text-[10.5px] font-bold leading-tight line-clamp-2 text-slate-800">
                                    {item.name}
                                  </p>
                                  <div
                                    className="mt-1.5 flex items-center justify-between gap-1"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <span className="text-[11.5px] font-black text-slate-900">
                                      ₹{item.price}
                                    </span>
                                    {qty === 0 ? (
                                      <button
                                        type="button"
                                        onClick={() => onAddToCart(item)}
                                        className="px-2 py-0.5 rounded-md bg-white border border-[#0C831F] text-[#0C831F] text-[10px] font-black cursor-pointer"
                                      >
                                        ADD
                                      </button>
                                    ) : (
                                      <span className="px-2 py-0.5 rounded-md bg-[#0C831F] text-white text-[10px] font-black">
                                        {qty}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                        </div>
                      </div>
                    )}

                    {/* Single-Line Tamper-Safe Berth Delivery Guarantee Strip */}
                    <button
                      type="button"
                      onClick={() => onTabChange('categories')}
                      className="mt-2.5 w-full rounded-xl bg-white/95 text-[#1E3A5F] px-3 py-2 flex items-center justify-between cursor-pointer active:scale-[0.99] transition-transform"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-lg bg-[#0C831F]/12 text-[#0C831F] flex items-center justify-center shrink-0">
                          <ShieldCheck className="w-3.5 h-3.5" />
                        </span>
                        <span className="text-[11px] font-extrabold truncate">
                          Tamper-sealed travel packs delivered directly to your berth
                        </span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-[#2E629C] shrink-0" />
                    </button>
                  </div>
                </div>

                {/* Overnight & Journey Comfort Picks Showcase */}
                {allEssentials.filter((p) => ['medicines', 'hygiene-baby'].includes(p.category_id)).length > 0 && (
                  <div className="px-3.5">
                    <div className="flex items-center justify-between mb-3 px-0.5">
                      <div>
                        <h2 className="text-[16px] font-black tracking-tight">
                          Sleep &amp; Berth Comfort
                        </h2>
                        <p className="text-[11px] font-semibold text-slate-400">
                          Essentials for smooth overnight travel
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedCategory('medicines')}
                        className="text-xs font-extrabold text-[#0C831F] cursor-pointer"
                      >
                        Explore →
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-x-2.5 gap-y-4">
                      {allEssentials
                        .filter((p) => ['medicines', 'hygiene-baby'].includes(p.category_id))
                        .slice(0, 3)
                        .map(renderEssentialCard)}
                    </div>
                  </div>
                )}

                {/* 5. Remaining Travel Essentials */}
                <div className="px-3.5">
                  <div className="flex items-center justify-between mb-3 px-0.5">
                    <h2 className="text-[16.5px] font-black tracking-tight">More on Board</h2>
                  </div>
                  <div className="grid grid-cols-3 gap-x-2.5 gap-y-5">
                    {allEssentials.slice(9).map(renderEssentialCard)}
                  </div>

                  {/* Single Occasional Blinkit "See all products" Footer Pill */}
                  <button
                    onClick={() => onTabChange('categories')}
                    className={`mt-5 w-full py-2.5 px-4 rounded-xl border flex items-center justify-center gap-2 text-xs font-extrabold cursor-pointer transition-colors ${
                      isDark
                        ? 'bg-[#171B24] border-white/[0.08] text-slate-200 hover:border-emerald-500/40'
                        : 'bg-[#F4F6F8] border-slate-200/80 text-slate-800 hover:bg-emerald-50'
                    }`}
                  >
                    <div className="flex items-center -space-x-1.5">
                      {allEssentials.slice(0, 3).map((t) => (
                        <img loading="lazy" decoding="async"
                          key={t.id}
                          src={t.image_url}
                          alt=""
                          className="w-5 h-5 rounded-full bg-white border border-slate-200 object-contain p-0.5"
                        />
                      ))}
                    </div>
                    <span>See all products</span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#0C831F]" />
                  </button>

                  {/* Larger, Interactive Item Request Box */}
                  <div className="mt-5">
                    {renderSuggestProductCard('Tell us what else you need packed before ANVT arrival')}
                  </div>

                  {/* Clean Bold Watermark Footer */}
                  <div
                    className={`mt-7 -mx-3.5 pt-10 pb-32 px-5 border-t select-none ${
                      isDark
                        ? 'border-white/[0.06] bg-gradient-to-b from-transparent to-[#090B0F]'
                        : 'border-slate-200/75 bg-gradient-to-b from-[#FFFFFF] via-[#F5F7FA] to-[#EDF1F5]'
                    }`}
                  >
                    <p
                      className={`text-[32px] font-black leading-[1.03] tracking-[-0.04em] ${
                        isDark ? 'text-slate-600/80' : 'text-[#BCC4D0]'
                      }`}
                    >
                      India&apos;s Train
                      <br />
                      Delivery
                    </p>
                    <div
                      className={`mt-3 pt-2.5 border-t flex items-center gap-1.5 text-[12px] font-bold ${
                        isDark
                          ? 'border-white/[0.06] text-slate-500'
                          : 'border-slate-200/70 text-slate-400'
                      }`}
                    >
                      <span>Crafted with</span>
                      <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
                      <span>for Passengers</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Category-Selected or Search-Active Focused Grid (Full items + Suggested More + Suggest Box + Footer!) */
              <div className="px-3.5 pt-5 space-y-6">
                <div>
                  <div className="flex items-center justify-between mb-3 px-0.5">
                    <h2 className="text-[16px] font-black">
                      {searchQuery
                        ? `Results for "${searchQuery}"`
                        : essentialsCategories.find((c) => c.id === selectedCategory)?.name ||
                          'Essentials'}
                    </h2>
                    <span className="text-xs font-semibold text-slate-400">
                      {essentialsProducts.length} items
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-x-2.5 gap-y-5">
                    {essentialsProducts.map(renderEssentialCard)}
                  </div>
                </div>

                {/* Also Suggested Items Below Focused Category (Ensures Full Scrollable Shelf!) */}
                {!searchQuery && allEssentials.filter((p) => p.category_id !== selectedCategory).length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-3 px-0.5">
                      <h3 className="text-[15px] font-black">More Essentials for Your Trip</h3>
                      <button
                        type="button"
                        onClick={() => setSelectedCategory('all')}
                        className="text-xs font-bold text-[#0C831F] cursor-pointer"
                      >
                        View all →
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-x-2.5 gap-y-5">
                      {allEssentials
                        .filter((p) => p.category_id !== selectedCategory)
                        .slice(0, 9)
                        .map(renderEssentialCard)}
                    </div>
                  </div>
                )}

                {/* Always Available Upgraded Suggest Card Inside Every Category */}
                {renderSuggestProductCard("Missing an item in this category? Request it and we'll stock it")}

                {/* Bold Signature Footer */}
                <div
                  className={`-mx-3.5 pt-8 pb-28 px-5 border-t select-none ${
                    isDark
                      ? 'border-white/[0.06] bg-gradient-to-b from-transparent to-[#090B0F]'
                      : 'border-slate-200/75 bg-gradient-to-b from-[#FFFFFF] via-[#F5F7FA] to-[#EDF1F5]'
                  }`}
                >
                  <p
                    className={`text-[32px] font-black leading-[1.03] tracking-[-0.04em] ${
                      isDark ? 'text-slate-600/80' : 'text-[#BCC4D0]'
                    }`}
                  >
                    India&apos;s Train
                    <br />
                    Delivery
                  </p>
                  <div
                    className={`mt-3 pt-2.5 border-t flex items-center gap-1.5 text-[12px] font-bold ${
                      isDark
                        ? 'border-white/[0.06] text-slate-500'
                        : 'border-slate-200/70 text-slate-400'
                    }`}
                  >
                    <span>Crafted with</span>
                    <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
                    <span>for Passengers</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'categories' && (
          <div className="px-4 pt-5 space-y-6">
            {isCafe && storeClosed ? (
              <CafeClosedCard
                actionLabel="Browse Essentials"
                onAction={() => {
                  setVertical('essentials');
                  onTabChange('home');
                }}
              />
            ) : isCafe ? (
              <CafeView
                theme="light"
                categories={categories}
                products={products}
                cart={cart}
                searchQuery=""
                vegOnly={vegOnly}
                hasCartItems={cartStats.count > 0}
                onAddToCart={onAddToCart}
                onRemoveFromCart={onRemoveFromCart}
                onSelectProduct={onSelectProduct}
                onSuggestProduct={submitProductSuggestion}
              />
            ) : (
              <div className="space-y-5">
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  {categoryPreviewItems.map((cat) => (
                    <button
                      key={`pill-${cat.id}`}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.id);
                        onTabChange('home');
                      }}
                      className={`shrink-0 inline-flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-full border text-xs font-black cursor-pointer active:scale-95 transition-transform ${
                        isDark
                          ? 'bg-[#161B24] border-white/10 text-white'
                          : 'bg-white border-slate-200 text-slate-800 shadow-2xs'
                      }`}
                    >
                      <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center p-1 overflow-hidden">
                        <img loading="lazy" decoding="async" src={cat.image} alt="" className="w-full h-full object-contain" />
                      </span>
                      <span>{cat.name}</span>
                    </button>
                  ))}
                </div>

                {essentialsCategories.map((cat) => {
                  const catProducts = allEssentials.filter((p) => p.category_id === cat.id);
                  if (catProducts.length === 0) return null;
                  return (
                    <div
                      key={cat.id}
                      className={`rounded-[24px] border p-3.5 space-y-3 ${
                        isDark
                          ? 'bg-[#131720] border-white/[0.08]'
                          : 'bg-[#FAFBFD] border-slate-200/90 shadow-2xs'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              isDark
                                ? 'bg-emerald-500/15 text-[#4ADE80]'
                                : 'bg-emerald-50 text-[#0C831F] border border-emerald-200/70'
                            }`}
                          >
                            <CategoryIcon name={cat.icon_name} className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <h2 className="text-[15.5px] font-black leading-tight truncate">
                              {cat.name}
                            </h2>
                            <p className="text-[10.5px] font-semibold text-slate-400">
                              {catProducts.length} items ready at ANVT
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setSelectedCategory(cat.id);
                            onTabChange('home');
                          }}
                          className="text-[11.5px] font-black text-[#0C831F] shrink-0 cursor-pointer bg-emerald-500/10 px-2.5 py-1 rounded-full"
                        >
                          View all →
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-x-2.5 gap-y-4">
                        {catProducts.slice(0, 6).map(renderEssentialCard)}
                      </div>
                    </div>
                  );
                })}

                {renderSuggestProductCard("Didn't find what you want? Suggest a category or item for ANVT")}

                <div
                  className={`-mx-4 pt-8 pb-24 px-5 border-t select-none ${
                    isDark
                      ? 'border-white/[0.06] bg-gradient-to-b from-transparent to-[#090B0F]'
                      : 'border-slate-200/75 bg-gradient-to-b from-[#FFFFFF] via-[#F5F7FA] to-[#EDF1F5]'
                  }`}
                >
                  <p
                    className={`text-[30px] font-black leading-[1.03] tracking-[-0.04em] ${
                      isDark ? 'text-slate-600/80' : 'text-[#BCC4D0]'
                    }`}
                  >
                    India&apos;s Train
                    <br />
                    Delivery
                  </p>
                  <div
                    className={`mt-3 pt-2.5 border-t flex items-center gap-1.5 text-[12px] font-bold ${
                      isDark
                        ? 'border-white/[0.06] text-slate-500'
                        : 'border-slate-200/70 text-slate-400'
                    }`}
                  >
                    <span>Crafted with</span>
                    <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
                    <span>for Passengers</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="px-4 pt-5 pb-28 space-y-4">
            {orders.length === 0 ? (
              <div
                className={`rounded-3xl border p-8 text-center ${
                  isDark
                    ? 'bg-[#161A22] border-white/[0.06]'
                    : 'bg-[#F8FAFC] border-slate-200/80'
                }`}
              >
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-[#0C831F] flex items-center justify-center mx-auto">
                  <Package className="w-7 h-7" />
                </div>
                <h3 className="mt-4 text-base font-extrabold">No orders placed yet</h3>
                <p className="mt-1 text-xs text-slate-500 max-w-[240px] mx-auto">
                  {storeClosed
                    ? 'You can still add items to your cart and order as soon as ANVT store reopens.'
                    : 'Add essentials or fresh cafe food and get them delivered right to your seat at ANVT.'}
                </p>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  onClick={() => onTabChange('home')}
                  className="mt-5 px-5 py-2.5 rounded-xl bg-[#0C831F] border-b-[3px] border-[#064E11] text-white text-xs font-extrabold cursor-pointer"
                >
                  Browse Catalog
                </motion.button>
              </div>
            ) : (
              (() => {
                const bundledOrders = consolidatedSameHaltCount > 1 && activeLiveOrder
                  ? activeLiveOrders.filter(
                      (o) =>
                        o.train_number === activeLiveOrder.train_number &&
                        o.station_code === activeLiveOrder.station_code
                    )
                  : [];
                const bundledIds = new Set(bundledOrders.map((o) => o.id));
                const remainingOrders = bundledOrders.length > 1
                  ? orders.filter((o) => !bundledIds.has(o.id))
                  : orders;

                return (
                  <>
                    {/* Unified Same-Halt Order Card when user placed 2+ orders arriving together at ANVT */}
                    {bundledOrders.length > 1 && activeLiveOrder && (
                      <div
                        className={`rounded-2xl border p-4 space-y-3 ${
                          isDark
                            ? 'bg-[#121D18] border-emerald-500/35'
                            : 'bg-white border-emerald-200 shadow-xs'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[11px] font-black text-[#0C831F]">
                              {bundledOrders.map((o) => o.order_code).join(' + ')}
                            </span>
                            <p className="text-sm font-extrabold mt-0.5 truncate">
                              #{activeLiveOrder.train_number} • {activeLiveOrder.train_name}
                            </p>
                            <p className="text-xs text-slate-400">
                              Arriving together • Coach {activeLiveOrder.coach}, Seat {activeLiveOrder.seat_number}
                            </p>
                          </div>
                          <span className="shrink-0 inline-flex items-center gap-1 text-[10.5px] font-black px-2.5 py-1 rounded-full border bg-emerald-500/15 border-emerald-500/30 text-[#0C831F]">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{bundledOrders.length} Orders Bundled</span>
                          </span>
                        </div>

                        <div
                          className={`border-t pt-2.5 space-y-1.5 ${
                            isDark ? 'border-white/[0.06]' : 'border-slate-100'
                          }`}
                        >
                          {bundledOrders.flatMap((bo) =>
                            bo.items.map((it, idx) => (
                              <div key={`${bo.id}-${idx}`} className="flex items-center justify-between text-xs">
                                <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                                  {it.quantity}× {it.name} ({it.unit})
                                </span>
                                <span className="font-bold">₹{it.price * it.quantity}</span>
                              </div>
                            ))
                          )}
                        </div>

                        <div
                          className={`border-t pt-2.5 flex items-center justify-between text-xs ${
                            isDark ? 'border-white/[0.06]' : 'border-slate-100'
                          }`}
                        >
                          <div>
                            <span className="text-slate-400 block text-[10.5px]">
                              Combined Total • {activeLiveOrder.payment_method}
                            </span>
                            <span className="text-sm font-black">
                              ₹{bundledOrders.reduce((sum, bo) => sum + bo.grand_total, 0)}
                            </span>
                          </div>
                          <motion.button
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setTrackingOrder(activeLiveOrder)}
                            className="inline-flex items-center gap-1.5 bg-[#0C831F] hover:bg-[#0A6F1A] border border-[#075813] border-b-[3px] border-b-[#05450E] text-white px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer shadow-xs"
                          >
                            <Navigation className="w-3 h-3 fill-white" />
                            <span>Track Live</span>
                          </motion.button>
                        </div>
                      </div>
                    )}

                    {remainingOrders.map((ord) => {
                      const stLower = String(ord.status).toLowerCase();
                      const isCancelled = stLower === 'cancelled';
                      const isDelivered = stLower === 'delivered' || stLower === 'completed';
                      return (
                        <div
                          key={ord.id}
                          className={`rounded-2xl border p-4 space-y-3 ${
                            isDark
                              ? 'bg-[#161A22] border-white/[0.08]'
                              : 'bg-white border-slate-200/80 shadow-xs'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <span className="text-xs font-extrabold text-[#0C831F]">
                                {ord.order_code}
                              </span>
                              <p className="text-sm font-extrabold mt-0.5 truncate">
                                #{ord.train_number} • {ord.train_name}
                              </p>
                              <p className="text-xs text-slate-400">
                                Coach {ord.coach}, Seat {ord.seat_number} • {ord.station_code} Halt
                              </p>
                            </div>
                            <span
                              className={`shrink-0 inline-flex items-center gap-1 text-[10.5px] font-black px-2.5 py-1 rounded-full border ${
                                isCancelled
                                  ? 'bg-rose-500/15 border-rose-400/35 text-rose-500'
                                  : isDelivered
                                  ? 'bg-emerald-500 border-emerald-500 text-white shadow-2xs'
                                  : 'bg-emerald-500/15 border-emerald-500/30 text-[#0C831F] capitalize'
                              }`}
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              {isCancelled
                                ? 'Cancelled • Refunded'
                                : isDelivered
                                ? 'Order Delivered ✓'
                                : ord.status}
                            </span>
                          </div>

                          <div
                            className={`border-t pt-2.5 space-y-1.5 ${
                              isDark ? 'border-white/[0.06]' : 'border-slate-100'
                            }`}
                          >
                            {ord.items.map((it, idx) => (
                              <div key={idx} className="flex items-center justify-between text-xs">
                                <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                                  {it.quantity}× {it.name} ({it.unit})
                                </span>
                                <span className="font-bold">₹{it.price * it.quantity}</span>
                              </div>
                            ))}
                          </div>

                          <div
                            className={`border-t pt-2.5 flex items-center justify-between text-xs ${
                              isDark ? 'border-white/[0.06]' : 'border-slate-100'
                            }`}
                          >
                            <div>
                              <span className="text-slate-400 block text-[10.5px]">
                                {ord.payment_method}
                              </span>
                              <span className="text-sm font-black">₹{ord.grand_total}</span>
                            </div>
                            <motion.button
                              whileTap={{ scale: 0.95 }}
                              onClick={() => setTrackingOrder(ord)}
                              className="inline-flex items-center gap-1.5 bg-[#0C831F] hover:bg-[#0A6F1A] border border-[#075813] border-b-[3px] border-b-[#05450E] text-white px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer shadow-xs"
                            >
                              <Navigation className="w-3 h-3 fill-white" />
                              <span>
                                {isCancelled
                                  ? 'Refund Status'
                                  : isDelivered
                                  ? 'Order Details'
                                  : 'Track Live'}
                              </span>
                            </motion.button>
                          </div>
                        </div>
                      );
                    })}
                  </>
                );
              })()
            )}
          </div>
        )}
      </div>

      {/* Persistent Live Order Tracking Bar Above Bottom Nav (Larger, Tappable, Hidden on Checkout/Orders) */}
      <AnimatePresence>
        {activeLiveOrder &&
          activeTab !== 'orders' &&
          !freshArrivalsOpen &&
          !isCheckoutOpen &&
          !trackingOrder && (
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              style={{ bottom: `${navVisible ? 74 : 16}px` }}
              className="fixed left-1/2 -translate-x-1/2 z-[35] w-[calc(100%-28px)] max-w-[388px] transition-[bottom] duration-200"
            >
              <button
                type="button"
                onClick={() => setTrackingOrder(activeLiveOrder)}
                className="w-full rounded-[20px] bg-[#092914]/95 backdrop-blur-md border border-[#22C55E]/40 border-b-[4px] border-b-[#041509] text-white px-4 py-2.5 shadow-[0_12px_28px_rgba(6,78,27,0.42)] flex items-center justify-between gap-2.5 cursor-pointer active:scale-[0.985] transition-transform"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="relative flex h-3 w-3 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#4ADE80] opacity-75" />
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-[#22C55E]" />
                  </span>
                  <div className="text-left min-w-0 leading-tight">
                    <p className="text-[13px] font-black truncate text-white">
                      {consolidatedSameHaltCount > 1
                        ? `${consolidatedSameHaltCount} Orders Combined • Delivered Together`
                        : activeLiveOrder.status === 'out_for_delivery'
                        ? 'Runner Out for Delivery'
                        : 'Order is Preparing • Live'}
                    </p>
                    <p className="text-[11px] font-semibold text-emerald-200 truncate mt-0.5">
                      #{activeLiveOrder.train_number} • Coach {activeLiveOrder.coach}, Seat{' '}
                      {activeLiveOrder.seat_number}
                      {consolidatedSameHaltCount > 1
                        ? ` (${activeLiveOrders.map((o) => o.order_code).slice(0, 2).join(' + ')})`
                        : ''}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 bg-[#22C55E] text-[#052613] text-[11.5px] font-black px-3 py-1.5 rounded-full flex items-center gap-0.5 shadow-xs">
                  Track
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </button>
            </motion.div>
          )}
      </AnimatePresence>

      {/* Blinkit-Style Floating "View cart" Pill — Accessible even when Store Closed (Checkout handles lock!) */}
      <AnimatePresence>
        {cartStats.count > 0 &&
          activeTab !== 'orders' &&
          !isCheckoutOpen &&
          !trackingOrder && (
            <motion.div
              initial={{ y: 24, opacity: 0, scale: 0.94 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 24, opacity: 0, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 360, damping: 26 }}
              style={{
                bottom: `${
                  freshArrivalsOpen
                    ? 20
                    : (navVisible ? 74 : 16) + (activeLiveOrder ? 64 : 0)
                }px`,
              }}
              className={`fixed left-1/2 -translate-x-1/2 transition-[bottom] duration-200 ${
                freshArrivalsOpen ? 'z-[48]' : 'z-[38]'
              }`}
            >
              <button
                onClick={() => {
                  if (freshArrivalsOpen) {
                    setFreshArrivalsOpen(false);
                    setFreshSearchOpen(false);
                  }
                  onOpenCart();
                }}
                className="w-[214px] h-[46px] bg-[#0C831F] hover:bg-[#0A6F1A] text-white rounded-full pl-1.5 pr-2 border border-[#075813] border-b-[3px] border-b-[#04390B] shadow-[0_10px_24px_rgba(12,131,31,0.38)] flex items-center justify-between gap-2 cursor-pointer active:scale-95 transition-transform"
              >
                {/* Crisp Fixed-Slot Product Thumbnails (Max 2 so pill stays constant compact size!) */}
                <div className="flex items-center -space-x-2 shrink-0 min-w-[36px]">
                  {cartStats.thumbs.slice(0, 2).map((ci, idx) => (
                    <div
                      key={ci.product.id}
                      style={{ zIndex: idx + 1 }}
                      className="w-7 h-7 rounded-full bg-white ring-2 ring-[#0C831F] overflow-hidden flex items-center justify-center p-0.5 shadow-2xs"
                    >
                      <img loading="lazy" decoding="async"
                        src={ci.product.image_url}
                        alt={ci.product.name}
                        className={
                          ci.product.mode === 'cafe'
                            ? 'w-full h-full object-cover rounded-full'
                            : 'w-full h-full object-contain rounded-full'
                        }
                      />
                    </div>
                  ))}
                </div>
                <div className="text-left leading-tight min-w-0 flex-1">
                  <p className="text-[12.5px] font-black tracking-tight leading-none">View cart</p>
                  <p className="text-[10px] font-bold text-emerald-100 mt-0.5 truncate">
                    {cartStats.count} {cartStats.count === 1 ? 'item' : 'items'} • ₹{cartStats.total}
                  </p>
                </div>
                <div className="w-6 h-6 rounded-full bg-[#065112] flex items-center justify-center shrink-0">
                  <ChevronRight className="w-3.5 h-3.5 text-white stroke-[2.5]" />
                </div>
              </button>
            </motion.div>
          )}
      </AnimatePresence>

      {/* Adaptive Frosted Capsule Bottom Navigation (White Glass in Light/Cafe, Obsidian Glass in Dark) */}
      {!isCheckoutOpen && !freshArrivalsOpen && !trackingOrder && (
        <motion.div
          animate={{ y: navVisible ? 0 : 96, opacity: navVisible ? 1 : 0 }}
          transition={{ type: 'spring', stiffness: 360, damping: 30 }}
          className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-56px)] max-w-[306px]"
        >
          <div
            className={`w-full rounded-full backdrop-blur-xl p-[4px] grid grid-cols-3 gap-0.5 relative border transition-colors ${
              isDark
                ? 'bg-[#171A21]/92 border-white/[0.11] shadow-[0_14px_34px_rgba(0,0,0,0.52)]'
                : 'bg-white/92 border-slate-200/95 shadow-[0_12px_30px_rgba(15,23,42,0.14)]'
            }`}
          >
            {(
              [
                { id: 'home', label: 'Home' },
                { id: 'orders', label: 'Orders' },
                { id: 'categories', label: 'Categories' },
              ] as const
            ).map(({ id, label }) => {
              const active = activeTab === id;
              const strokeActive = isDark ? '#F3B63A' : '#0C831F';
              const strokeInactive = isDark ? '#9CA3AF' : '#64748B';
              const fillActiveSoft = isDark ? '#785216' : '#BBF7D0';
              const fillAccent = isDark ? '#FACC15' : '#0C831F';
              const fillIdleBg = isDark ? '#262B35' : 'none';
              return (
                <button
                  key={id}
                  onClick={() => onTabChange(id)}
                  className="relative z-10 flex flex-col items-center justify-center py-1.5 rounded-full transition-transform active:scale-95 cursor-pointer"
                >
                  {active && (
                    <motion.div
                      layoutId="railquick-capsule-active"
                      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                      className={`absolute inset-0 rounded-full -z-10 ${
                        isDark
                          ? 'bg-[#262B35] border border-white/[0.10] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                          : 'bg-[#ECFDF5] border border-[#0C831F]/25 shadow-2xs'
                      }`}
                    />
                  )}

                  {id === 'home' && (
                    <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]">
                      <path
                        d="M4.2 10.6L12 4.1l7.8 6.5c.4.3.7.9.7 1.4v6.7a1.8 1.8 0 0 1-1.8 1.8H5.3a1.8 1.8 0 0 1-1.8-1.8V12c0-.5.3-1.1.7-1.4Z"
                        fill={active ? fillActiveSoft : fillIdleBg}
                        stroke={active ? strokeActive : strokeInactive}
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M9.6 20.5v-5.2a2.4 2.4 0 0 1 4.8 0v5.2Z"
                        fill={active ? fillAccent : 'none'}
                        stroke={active ? fillAccent : strokeInactive}
                        strokeWidth="1.6"
                      />
                    </svg>
                  )}

                  {id === 'orders' && (
                    <div className="relative">
                      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]">
                        <path
                          d="M5.5 9.5h13l-1.1 9.5a1.8 1.8 0 0 1-1.8 1.6H8.4a1.8 1.8 0 0 1-1.8-1.6L5.5 9.5Z"
                          fill={active ? fillActiveSoft : fillIdleBg}
                          stroke={active ? strokeActive : strokeInactive}
                          strokeWidth="1.8"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M9 9.5V7a3 3 0 0 1 6 0v2.5"
                          fill="none"
                          stroke={active ? strokeActive : strokeInactive}
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                        <path
                          d="M12 16.4c-.9-.7-2.2-1.8-2.2-2.8a1.2 1.2 0 0 1 2.2-.7 1.2 1.2 0 0 1 2.2.7c0 1-1.3 2.1-2.2 2.8Z"
                          fill={active ? fillAccent : strokeInactive}
                        />
                      </svg>
                      {activeLiveOrder && (
                        <span
                          className={`absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-[#22C55E] ring-2 ${
                            isDark ? 'ring-[#171A21]' : 'ring-white'
                          }`}
                        />
                      )}
                    </div>
                  )}

                  {id === 'categories' && (
                    <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]">
                      <circle
                        cx="7.5"
                        cy="7.5"
                        r="3"
                        fill={active ? fillActiveSoft : 'none'}
                        stroke={active ? strokeActive : strokeInactive}
                        strokeWidth="2"
                      />
                      <circle
                        cx="16.5"
                        cy="7.5"
                        r="3"
                        fill={active ? fillActiveSoft : fillIdleBg}
                        stroke={active ? fillAccent : strokeInactive}
                        strokeWidth="2"
                      />
                      <circle
                        cx="7.5"
                        cy="16.5"
                        r="3"
                        fill={active ? fillActiveSoft : fillIdleBg}
                        stroke={active ? fillAccent : strokeInactive}
                        strokeWidth="2"
                      />
                      <circle
                        cx="16.5"
                        cy="16.5"
                        r="3"
                        fill={active ? fillActiveSoft : fillIdleBg}
                        stroke={active ? strokeActive : strokeInactive}
                        strokeWidth="2"
                      />
                    </svg>
                  )}

                  <span
                    className={`text-[9.5px] mt-0.5 tracking-tight transition-colors ${
                      active
                        ? isDark
                          ? 'font-extrabold text-white'
                          : 'font-extrabold text-[#065F46]'
                        : isDark
                        ? 'font-semibold text-[#D1D5DB]'
                        : 'font-semibold text-slate-600'
                    }`}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Swish Exact "✦ FRESH ARRIVALS ✦" Draped Purple Curtain Reveal Screen + Inline Search */}
      <AnimatePresence>
        {freshArrivalsOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/65 flex justify-center"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className={`w-full max-w-[430px] min-h-dvh overflow-y-auto pb-20 ${
                isDark ? 'bg-[#0C0F14] text-white' : 'bg-[#FFFFFF] text-[#0F172A]'
              }`}
            >
              {/* Draped Purple Curtain Header (Collapses seamlessly to slim search bar when searching, returns on Back!) */}
              <div
                className={`relative overflow-hidden text-white px-4 transition-all duration-200 ${
                  freshSearchOpen ? 'pt-3.5 pb-4' : 'pt-4 pb-10'
                }`}
                style={{
                  backgroundImage: `
                    repeating-linear-gradient(90deg, rgba(192,132,252,0.14) 0px, rgba(88,28,135,0.28) 22px, rgba(168,85,247,0.12) 44px),
                    radial-gradient(ellipse at 55% 20%, #A855F7 0%, #7E22CE 48%, #4C1D95 100%)
                  `,
                }}
              >
                {/* Top Circular Controls: ← Back (exits search first, then overlay) & Single Inline Search Pill */}
                <div className="relative z-20 flex items-center justify-between gap-2.5">
                  <button
                    onClick={() => {
                      if (freshSearchOpen) {
                        setFreshSearchOpen(false);
                        setFreshSearchQuery('');
                        setFreshSuggestedQuery(null);
                      } else {
                        setFreshArrivalsOpen(false);
                        setFreshSearchQuery('');
                      }
                    }}
                    className="w-9 h-9 rounded-full bg-black/30 hover:bg-black/45 backdrop-blur flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>

                  {freshSearchOpen ? (
                    <div className="flex-1 flex items-center gap-2 bg-white text-slate-900 rounded-full px-3.5 h-9 shadow-lg">
                      <Search className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                      <input
                        autoFocus
                        value={freshSearchQuery}
                        onChange={(e) => {
                          setFreshSearchQuery(e.target.value);
                          setFreshSuggestedQuery(null);
                        }}
                        placeholder="Search fresh arrivals..."
                        className="w-full bg-transparent text-xs font-semibold focus:outline-none placeholder:text-slate-400"
                      />
                      {freshSearchQuery && (
                        <button
                          onClick={() => {
                            setFreshSearchQuery('');
                            setFreshSuggestedQuery(null);
                          }}
                          className="text-slate-400 hover:text-slate-700 cursor-pointer p-0.5"
                          title="Clear search"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      onClick={() => setFreshSearchOpen(true)}
                      className="w-9 h-9 rounded-full bg-black/30 hover:bg-black/45 backdrop-blur flex items-center justify-center cursor-pointer shrink-0"
                      title="Search Fresh Arrivals"
                    >
                      <Search className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Exact Swish Platter + Raised Silver Cloche Composition (Shown when NOT actively searching) */}
                {!freshSearchOpen && (
                  <div className="relative mt-5 mb-2 flex flex-col items-center text-center">
                    {/* Lifted Metallic Chrome Cloche Dome at Top Right */}
                    <div className="pointer-events-none absolute -top-9 right-2 w-[124px] h-[58px] rotate-[16deg] z-20">
                      <svg viewBox="0 0 180 74" className="w-full h-full drop-shadow-[0_14px_22px_rgba(0,0,0,0.45)]">
                        <defs>
                          <linearGradient id="clocheChromeTop" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#FFFFFF" />
                            <stop offset="28%" stopColor="#E5E7EB" />
                            <stop offset="56%" stopColor="#6B7280" />
                            <stop offset="82%" stopColor="#F3F4F6" />
                            <stop offset="100%" stopColor="#374151" />
                          </linearGradient>
                        </defs>
                        <circle cx="90" cy="11" r="6.5" fill="url(#clocheChromeTop)" stroke="#FFFFFF" strokeWidth="1" />
                        <path
                          d="M26 60 C26 24, 52 14, 90 14 C128 14, 154 24, 154 60 Z"
                          fill="url(#clocheChromeTop)"
                        />
                        <path
                          d="M44 48 C48 28, 66 20, 82 19"
                          fill="none"
                          stroke="rgba(255,255,255,0.65)"
                          strokeWidth="4"
                          strokeLinecap="round"
                        />
                        <rect x="18" y="59" width="144" height="7" rx="3.5" fill="#F3F4F6" />
                      </svg>
                    </div>

                    {/* Centered Stacked Swish "✦ FRESH ✦ / ARRIVALS" Typography */}
                    <div className="relative z-10 flex items-center justify-center gap-2">
                      <Sparkles className="w-5 h-5 text-[#FEF08A] fill-[#FEF08A] shrink-0" />
                      <h2 className="text-[40px] font-black uppercase leading-[0.84] tracking-[-0.04em] text-[#FEF9C3] drop-shadow-[0_4px_12px_rgba(0,0,0,0.35)]">
                        FRESH
                      </h2>
                      <Sparkles className="w-5 h-5 text-[#FEF08A] fill-[#FEF08A] shrink-0" />
                    </div>
                    <h3 className="relative z-10 text-[42px] font-black uppercase leading-[0.88] tracking-[-0.04em] text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.4)]">
                      ARRIVALS
                    </h3>

                    {/* Wide Chrome Platter Plate Directly Below Title + White Rim Sparkle */}
                    <div className="relative w-[210px] h-[18px] mt-2 pointer-events-none">
                      <svg viewBox="0 0 220 18" className="w-full h-full drop-shadow-[0_8px_12px_rgba(0,0,0,0.45)]">
                        <defs>
                          <linearGradient id="platterShineBottom" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#9CA3AF" />
                            <stop offset="35%" stopColor="#FFFFFF" />
                            <stop offset="68%" stopColor="#6B7280" />
                            <stop offset="100%" stopColor="#D1D5DB" />
                          </linearGradient>
                        </defs>
                        <ellipse cx="110" cy="7" rx="104" ry="5.5" fill="url(#platterShineBottom)" />
                        <path d="M40 10 L180 10 L166 15 L54 15 Z" fill="#4B5563" opacity="0.65" />
                      </svg>
                      <Sparkles className="absolute -right-1 -top-1.5 w-4 h-4 text-white fill-white drop-shadow" />
                    </div>
                  </div>
                )}

                {/* Concave Smooth Bottom Curtain Arch Matching Swish Reference Screenshot */}
                {!freshSearchOpen && (
                  <svg
                    viewBox="0 0 430 18"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute bottom-0 inset-x-0 w-full h-[16px]"
                  >
                    <path
                      d="M0,18 Q215,0 430,18 L430,18 L0,18 Z"
                      fill={isDark ? '#0C0F14' : '#FFFFFF'}
                    />
                  </svg>
                )}
              </div>

              {storeClosed ? (
                <div className="px-4 pt-8 pb-6">
                  <CafeClosedCard
                    variant="arrivals"
                    actionLabel="Browse Essentials"
                    onAction={() => {
                      setFreshArrivalsOpen(false);
                      setFreshSearchOpen(false);
                      setFreshSearchQuery('');
                      setVertical('essentials');
                      onTabChange('home');
                    }}
                  />
                </div>
              ) : (
              <>
              {/* Swish Framed Veg & Bestseller Outline Chips */}
              <div className="px-3.5 pt-3.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
                <button
                  onClick={() => setFreshDietFilter((f) => (f === 'veg' ? 'all' : 'veg'))}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer transition-colors flex items-center gap-1.5 shrink-0 ${
                    freshDietFilter === 'veg'
                      ? 'bg-[#E9FAEE] border-[#0C831F] text-[#0C831F]'
                      : isDark
                      ? 'bg-[#171B24] border-white/10 text-slate-300'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  <span className="w-3.5 h-3.5 rounded-[3px] border border-[#0C831F] flex items-center justify-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0C831F]" />
                  </span>
                  <span>Veg</span>
                </button>

                <button
                  onClick={() =>
                    setFreshDietFilter((f) => (f === 'bestseller' ? 'all' : 'bestseller'))
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer transition-colors flex items-center gap-1.5 shrink-0 ${
                    freshDietFilter === 'bestseller'
                      ? 'bg-purple-500/15 border-purple-500 text-purple-700 dark:text-purple-300'
                      : isDark
                      ? 'bg-[#171B24] border-white/10 text-slate-300'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  <span>Chef Special</span>
                </button>

                <button
                  onClick={() =>
                    setFreshDietFilter((f) => (f === 'under-79' ? 'all' : 'under-79'))
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer transition-colors shrink-0 ${
                    freshDietFilter === 'under-79'
                      ? 'bg-[#E9FAEE] border-[#0C831F] text-[#0C831F]'
                      : isDark
                      ? 'bg-[#171B24] border-white/10 text-slate-300'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  Under ₹79
                </button>

                <span className="ml-auto text-[11px] font-bold text-slate-400 shrink-0 pl-2">
                  {freshArrivalProducts.length} items
                </span>
              </div>

              {/* Empty Search in Fresh Arrivals -> Suggest Item to Supabase + More Cafe Specials */}
              {freshArrivalProducts.length === 0 ? (
                <div className="px-3.5 pt-5 space-y-5">
                  <div
                    className={`py-6 px-4 rounded-3xl border text-center space-y-3 ${
                      isDark
                        ? 'bg-[#161A22] border-white/[0.08]'
                        : 'bg-[#F8FAFC] border-slate-200'
                    }`}
                  >
                    <p className="text-sm font-extrabold">
                      Didn&apos;t find &ldquo;{freshSearchQuery}&rdquo;? Tell us!
                    </p>
                    <p className="text-xs text-slate-500">
                      Suggest this dish for our ANVT cloud kitchen and we&apos;ll add it soon.
                    </p>
                    {freshSearchQuery.trim() && (
                      <div>
                        {freshSuggestedQuery === freshSearchQuery.trim() ? (
                          <div className="inline-flex items-center gap-1.5 bg-emerald-500/15 text-[#0C831F] px-4 py-2 rounded-xl text-xs font-extrabold">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Suggested &ldquo;{freshSuggestedQuery}&rdquo; — saved!</span>
                          </div>
                        ) : (
                          <motion.button
                            whileTap={{ scale: 0.96 }}
                            onClick={handleFreshSuggest}
                            disabled={freshSuggesting}
                            className="inline-flex items-center gap-2 bg-[#0C831F] border-b-[4px] border-[#064E11] text-white px-5 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-60"
                          >
                            {freshSuggesting ? (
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
                    <h4 className="text-[15px] font-black mb-3">
                      Explore Other Fresh Kitchen Items
                    </h4>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-5">
                      {products
                        .filter((p) => p.mode === 'cafe')
                        .slice(0, 6)
                        .map((item) => {
                          const qty = cart[item.id]?.quantity || 0;
                          return (
                            <div
                              key={item.id}
                              onClick={() => {
                                setFreshArrivalsOpen(false);
                                setFreshSearchOpen(false);
                                setFreshSearchQuery('');
                                onSelectProduct(item);
                              }}
                              className="flex flex-col cursor-pointer"
                            >
                              <div
                                className={`relative h-[142px] rounded-[20px] overflow-hidden border ${
                                  isDark
                                    ? 'border-white/10 bg-[#171B24]'
                                    : 'border-slate-200/75 bg-slate-100'
                                }`}
                              >
                                <img loading="lazy" decoding="async"
                                  src={item.image_url}
                                  alt={item.name}
                                  className="w-full h-full object-cover"
                                />
                                <div
                                  className="absolute bottom-2 right-2"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {qty === 0 ? (
                                    <button
                                      onClick={() => onAddToCart(item)}
                                      className="bg-white border-[1.5px] border-[#074B27] border-b-[4px] border-b-[#074B27] text-[#0F172A] font-black uppercase rounded-[11px] px-3 py-1 text-[11px] cursor-pointer"
                                    >
                                      Add
                                    </button>
                                  ) : (
                                    <span className="bg-[#0C831F] text-white font-black rounded-[11px] px-2.5 py-1 text-[11px]">
                                      {qty} added
                                    </span>
                                  )}
                                </div>
                              </div>
                              <p className="mt-1.5 text-[13px] font-extrabold line-clamp-1">
                                {item.name}
                              </p>
                              <p className="text-[13px] font-black">₹{item.price}</p>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </div>
              ) : (
                /* 2-Col Swish Fresh Arrivals Cards with Tactile Bistro Buttons */
                <div className="px-3.5 pt-4 grid grid-cols-2 gap-x-3 gap-y-5">
                  {freshArrivalProducts.map((item) => {
                    const qty = cart[item.id]?.quantity || 0;
                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          setFreshArrivalsOpen(false);
                          setFreshSearchOpen(false);
                          setFreshSearchQuery('');
                          onSelectProduct(item);
                        }}
                        className="flex flex-col cursor-pointer"
                      >
                        <div
                          className={`relative h-[152px] rounded-[20px] overflow-hidden border ${
                            isDark ? 'border-white/10 bg-[#171B24]' : 'border-slate-200/75 bg-slate-100'
                          }`}
                        >
                          <img loading="lazy" decoding="async"
                            src={item.image_url}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#F3E8FF]/95 text-[#7E22CE] text-[10px] font-extrabold shadow-2xs">
                            + New
                          </span>
                          <div className="absolute bottom-2.5 left-2.5 w-4 h-4 rounded-[4px] border border-[#15803D] bg-white/95 flex items-center justify-center">
                            <span className="w-2 h-2 rounded-full bg-[#15803D]" />
                          </div>
                          <div
                            className="absolute bottom-2 right-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {qty === 0 ? (
                              <motion.button
                                whileTap={{ scale: 0.94, y: 2 }}
                                onClick={() => onAddToCart(item)}
                                className="bg-white border-[1.5px] border-[#074B27] border-b-[4.5px] border-b-[#074B27] active:border-b-[2px] text-[#0F172A] font-black uppercase rounded-[11px] px-3.5 py-1 text-[11.5px] cursor-pointer shadow-xs"
                              >
                                Add
                              </motion.button>
                            ) : (
                              <div className="flex items-center bg-[#0C831F] border border-[#075813] border-b-[4.5px] border-b-[#05450E] text-white rounded-[11px] overflow-hidden">
                                <button
                                  onClick={() => onRemoveFromCart(item.id)}
                                  className="px-2 py-1 cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="px-1.5 text-xs font-black">{qty}</span>
                                <button
                                  onClick={() => onAddToCart(item)}
                                  className="px-2 py-1 cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="mt-2 px-0.5">
                          <span
                            className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                              isDark
                                ? 'bg-white/5 border-white/15 text-slate-300'
                                : 'bg-slate-50 border-slate-200 text-slate-600'
                            }`}
                          >
                            {item.unit}
                          </span>
                          <h4 className="mt-1.5 text-[13.5px] font-extrabold leading-tight line-clamp-1">
                            {item.name}
                          </h4>
                          <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-2 leading-snug">
                            {item.description}
                          </p>
                          <p className="mt-1.5 text-[14.5px] font-black">₹{item.price}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Blinkit Real-Time Order Tracker Sheet from Orders Tab / Persistent Live Bar */}
      <AnimatePresence>
        {trackingOrder && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/65 flex justify-center"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-[430px] overflow-y-auto"
            >
              <BlinkitOrderTracker
                theme={isDark ? 'dark' : 'light'}
                order={trackingOrder}
                siblingOrders={activeLiveOrders.filter(
                  (o) =>
                    o.order_code !== trackingOrder.order_code &&
                    o.train_number === trackingOrder.train_number &&
                    o.station_code === trackingOrder.station_code
                )}
                journey={journey}
                products={products}
                onClose={() => setTrackingOrder(null)}
                onSelectOrder={(ord) => setTrackingOrder(ord)}
                onOpenContact={
                  onOpenContact
                    ? () => {
                        setTrackingOrder(null);
                        onOpenContact();
                      }
                    : undefined
                }
                onOrderUpdated={(upd) => {
                  setTrackingOrder(upd);
                  onOrderUpdated?.(upd);
                }}
                primaryCtaLabel="Back to Home Screen"
                onPrimaryCta={() => {
                  setTrackingOrder(null);
                  onTabChange('home');
                }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Seat Edit Modal */}
      <AnimatePresence>
        {seatModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end justify-center"
            onClick={() => setSeatModalOpen(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-[430px] border-t rounded-t-[28px] p-5 ${
                isDark
                  ? 'bg-[#161A22] border-white/10 text-white'
                  : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <TrainFront className="w-5 h-5 text-[#0C831F]" />
                  <h3 className="text-base font-extrabold">Seat Delivery Details</h3>
                </div>
                <button
                  onClick={() => setSeatModalOpen(false)}
                  className={`p-1.5 rounded-full cursor-pointer ${
                    isDark ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-400 mb-3">
                Delivering to <strong>{journey.trainName}</strong> at ANVT halt.
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">Coach</label>
                  <input
                    value={editCoach}
                    onChange={(e) => setEditCoach(e.target.value.toUpperCase())}
                    placeholder="e.g. B2"
                    className={`w-full border rounded-xl px-3 py-2.5 text-sm font-bold focus:outline-none focus:border-[#0C831F] ${
                      isDark
                        ? 'bg-[#0C0F14] border-white/15 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Seat / Berth
                  </label>
                  <input
                    value={editSeat}
                    onChange={(e) => setEditSeat(e.target.value)}
                    placeholder="e.g. 45 (LB)"
                    className={`w-full border rounded-xl px-3 py-2.5 text-sm font-bold focus:outline-none focus:border-[#0C831F] ${
                      isDark
                        ? 'bg-[#0C0F14] border-white/15 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </div>
              </div>

              <div className="mt-4 flex gap-2.5">
                <button
                  onClick={() => {
                    onUpdateSeat(editCoach || 'B2', editSeat || '45');
                    setSeatModalOpen(false);
                  }}
                  className="flex-1 h-11 rounded-xl bg-[#0C831F] font-bold text-sm text-white cursor-pointer"
                >
                  Save Seat
                </button>
                <button
                  onClick={() => {
                    setSeatModalOpen(false);
                    onSwitchTrain();
                  }}
                  className={`px-4 h-11 rounded-xl font-bold text-xs cursor-pointer ${
                    isDark ? 'bg-white/10 text-slate-200' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  Change PNR / Train
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
