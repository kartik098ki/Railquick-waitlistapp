import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Plus,
  Minus,
  TrainFront,
  Loader2,
  CheckCircle2,
  FileText,
  Truck,
  ShoppingBag,
  Clock,
  Share2,
  Utensils,
  ChevronRight,
  ChevronUp,
  Coffee,
  Navigation,
  Sparkles,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  AppTheme,
  CartItem,
  JourneyContext,
  OrderRecord,
  ProductItem,
  StoreSettings,
  UserProfile,
} from '../types';
import { BlinkitOrderTracker } from './BlinkitOrderTracker';
import { useBackHandler } from '../lib/backHandler';
import { shareContentNative } from '../lib/supabase';
import type { AnvtCutoffState } from '../lib/anvtTimer';

interface CartSheetProps {
  theme: AppTheme;
  open: boolean;
  onClose: () => void;
  user: UserProfile;
  journey: JourneyContext;
  storeSettings: StoreSettings;
  anvtCutoff?: AnvtCutoffState;
  products: ProductItem[];
  cart: Record<string, CartItem>;
  onAddProduct: (product: ProductItem, preferences?: string[], note?: string) => void;
  onAdd: (productId: string) => void;
  onRemove: (productId: string) => void;
  onUpdatePreferences?: (productId: string, preferences: string[], note: string) => void;
  onUpdateSeat: (coach: string, seat: string) => void;
  onOrderSuccess: (order: OrderRecord) => void;
  onOrderUpdated?: (order: OrderRecord) => void;
  onStoreClosedDuringCheckout: () => void;
  onBackToHome?: () => void;
  onOpenContact?: () => void;
  activeTrainOrdersCount?: number;
}

export const CartSheet: React.FC<CartSheetProps> = ({
  theme,
  open,
  onClose,
  user,
  journey,
  storeSettings,
  anvtCutoff,
  products,
  cart,
  onAddProduct,
  onAdd,
  onRemove,
  onUpdatePreferences,
  onUpdateSeat,
  onOrderSuccess,
  onOrderUpdated,
  onStoreClosedDuringCheckout,
  onBackToHome,
  onOpenContact,
  activeTrainOrdersCount = 0,
}) => {
  const isDark = theme === 'dark';
  const [coach, setCoach] = useState(
    journey.coach === 'Coach' ? 'B2' : journey.coach.replace(/^Coach\s*/i, '')
  );
  const [seat, setSeat] = useState(
    journey.seatNumber === 'Select Seat' ? '45' : journey.seatNumber
  );
  const [editingSeat, setEditingSeat] = useState(false);
  const [skipCutlery, setSkipCutlery] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<'UPI on Seat Delivery' | 'Cash on Seat'>(
    'UPI on Seat Delivery'
  );
  const [payOpen, setPayOpen] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<OrderRecord | null>(null);
  const [showLiveTracker, setShowLiveTracker] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [upsellCat, setUpsellCat] = useState<'all' | 'water-drinks' | 'snacks' | 'cafe' | 'medicines'>('all');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  useBackHandler(
    open,
    () => {
      if (placedOrder && showLiveTracker) {
        setPlacedOrder(null);
        setShowLiveTracker(false);
        (onBackToHome || onClose)();
        return true;
      }
      if (payOpen) {
        setPayOpen(false);
        return true;
      }
      if (editingSeat) {
        setEditingSeat(false);
        return true;
      }
      onClose();
      return true;
    },
    38
  );

  // Brief celebratory "Order Confirmed!" flash (~1.35s) then immediately opens Live Tracking
  useEffect(() => {
    if (!placedOrder || showLiveTracker) return;
    const timer = setTimeout(() => setShowLiveTracker(true), 1350);
    return () => clearTimeout(timer);
  }, [placedOrder, showLiveTracker]);

  const items = Object.values(cart);
  const essentialItems = useMemo(
    () => items.filter((i) => (i.product.mode || 'essentials') !== 'cafe'),
    [items]
  );
  const cafeItems = useMemo(
    () => items.filter((i) => i.product.mode === 'cafe'),
    [items]
  );

  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const itemTotal = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const mrpTotal = items.reduce(
    (sum, i) => sum + Math.max(i.product.mrp, i.product.price) * i.quantity,
    0
  );
  const totalSavings = Math.max(0, mrpTotal - itemTotal);
  const deliveryFee = itemTotal >= storeSettings.min_free_delivery ? 0 : storeSettings.delivery_fee;
  const grandTotal = itemTotal + deliveryFee;

  const upsells = useMemo(() => {
    const available = products.filter(
      (p) => !cart[p.id] && (storeSettings.is_open || p.mode !== 'cafe')
    );
    if (upsellCat === 'all') {
      const ids = [
        'bisleri-1l',
        'cafe-masala-chai',
        'cafe-samosa',
        'kurkure-masala-munch',
        'dolo-650',
        'dairy-milk',
        'amul-kool',
        'electral-ors',
        'maggi-cuppa',
      ];
      const preferred = available.filter((p) => ids.includes(p.id));
      const rest = available.filter((p) => !ids.includes(p.id));
      return [...preferred, ...rest].slice(0, 6);
    }
    if (upsellCat === 'cafe') {
      return available.filter((p) => p.mode === 'cafe').slice(0, 6);
    }
    if (upsellCat === 'medicines') {
      return available
        .filter((p) => p.category_id === 'medicines' || p.category_id === 'hygiene-baby')
        .slice(0, 6);
    }
    return available.filter((p) => p.category_id === upsellCat).slice(0, 6);
  }, [products, cart, upsellCat, storeSettings.is_open]);

  const anvtArrival = journey.serviceability?.anvtStopDetails?.arrival || 'scheduled arrival';

  const handleShareCart = async () => {
    const summary = items.map((i) => `${i.quantity}x ${i.product.name}`).join(', ');
    const text = `My RailQuick order for ${journey.trainName} (Coach ${coach}, Seat ${seat}): ${summary} — Total ₹${grandTotal}`;
    await shareContentNative({
      title: `RailQuick Cart — ${journey.trainName}`,
      text,
    });
  };

  const isOrderingBlocked = !storeSettings.is_open || Boolean(anvtCutoff?.isOrderingClosed);

  const handlePlaceOrder = async () => {
    if (!storeSettings.is_open) {
      setErrorMsg('Closed right now');
      return;
    }
    if (anvtCutoff?.isOrderingClosed) {
      setErrorMsg(
        anvtCutoff.cutoffReason ||
          'Ordering closed — We need 15 mins before ANVT arrival to prepare & pack your order.'
      );
      return;
    }
    if (!coach.trim() || !seat.trim()) {
      setEditingSeat(true);
      setErrorMsg('Please enter your Coach and Seat number for seat-side delivery.');
      return;
    }
    setPlacing(true);
    setErrorMsg(null);
    onUpdateSeat(coach.trim().toUpperCase(), seat.trim());

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: user.id,
          user_email: user.email,
          user_name: user.fullName,
          pnr_number: journey.pnr || null,
          journey_date: journey.formattedDate || null,
          train_number: journey.trainNumber,
          train_name: journey.trainName,
          coach: coach.trim().toUpperCase(),
          seat_number: seat.trim(),
          items: items.map((i) => ({
            id: i.product.id,
            name: i.product.name,
            unit: i.product.unit,
            price: i.product.price,
            quantity: i.quantity,
            image_url: i.product.image_url,
            preferences: i.preferences,
            note: i.note,
            mode: i.product.mode || 'essentials',
          })),
          item_total: itemTotal,
          delivery_fee: deliveryFee,
          grand_total: grandTotal,
          payment_method: paymentMethod,
        }),
      });
      const json = await res.json();
      if (json.storeClosed) {
        onStoreClosedDuringCheckout();
        return;
      }
      if (!res.ok || !json.success) {
        setErrorMsg(json.error || 'Could not place order. Please try again.');
        setPlacing(false);
        return;
      }
      setPlacedOrder(json.order);
      setShowLiveTracker(false);
      onOrderSuccess(json.order);
    } catch {
      setErrorMsg('Network error placing order.');
    } finally {
      setPlacing(false);
    }
  };

  const CAFE_QUICK_PREFS = [
    'Extra Chutney',
    'Less Sugar',
    'Piping Hot',
    'Mild Spice',
    'Less Oil',
    'No Onion/Garlic',
    'Extra Butter',
  ];

  const renderCartItemRow = ({ product, quantity, preferences, note }: CartItem) => (
    <div key={product.id} className="py-3 space-y-2.5">
      <div className="flex items-center gap-3">
        <div
          className={`w-[54px] h-[54px] rounded-2xl overflow-hidden flex items-center justify-center p-1 shrink-0 border ${
            isDark ? 'bg-[#0D1016] border-white/10' : 'bg-[#F8FAFC] border-slate-200/70'
          }`}
        >
          <img
            src={product.image_url}
            alt={product.name}
            className={
              product.mode === 'cafe'
                ? 'w-full h-full object-cover rounded-xl'
                : 'w-full h-full object-contain'
            }
          />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[13.5px] font-extrabold truncate">{product.name}</p>
          <p className="text-[11px] text-slate-400 font-medium">{product.unit}</p>
          <span className="inline-block mt-1 text-[10px] font-bold bg-emerald-500/10 text-[#0C831F] px-2 py-0.5 rounded-md">
            {product.delivery_eta}
          </span>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <div className="flex items-center bg-[#0C831F] border-b-[2px] border-[#064E11] text-white rounded-xl overflow-hidden shadow-xs">
            <button
              onClick={() => onRemove(product.id)}
              className="px-2.5 py-1.5 hover:bg-black/15 cursor-pointer"
            >
              <Minus className="w-3 h-3 stroke-[2.6]" />
            </button>
            <span className="px-2 text-xs font-black">{quantity}</span>
            <button
              onClick={() => onAdd(product.id)}
              className="px-2.5 py-1.5 hover:bg-black/15 cursor-pointer"
            >
              <Plus className="w-3 h-3 stroke-[2.6]" />
            </button>
          </div>
          <span className="text-xs font-black">₹{product.price * quantity}</span>
        </div>
      </div>

      {/* Horizontal Swipeable Cafe Preferences + Add Custom Kitchen Note */}
      {product.mode === 'cafe' && onUpdatePreferences && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-extrabold text-slate-400 px-0.5">
            <span className="inline-flex items-center gap-1 text-[#0C831F]">
              <SlidersHorizontal className="w-3 h-3" />
              Swipe to add preferences
            </span>
            <button
              type="button"
              onClick={() => setEditingNoteId(editingNoteId === product.id ? null : product.id)}
              className="text-[10.5px] font-black text-[#0C831F] underline underline-offset-2 cursor-pointer"
            >
              {note ? 'Edit note' : '+ Add note'}
            </button>
          </div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {CAFE_QUICK_PREFS.map((p) => {
              const active = (preferences || []).includes(p);
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    const cur = preferences || [];
                    const next = active ? cur.filter((x) => x !== p) : [...cur, p];
                    onUpdatePreferences(product.id, next, note || '');
                  }}
                  className={`shrink-0 px-2.5 py-1 rounded-full text-[10.5px] font-bold border cursor-pointer transition-all active:scale-95 ${
                    active
                      ? 'bg-[#0C831F] border-[#075813] text-white shadow-2xs'
                      : isDark
                      ? 'bg-white/[0.06] border-white/10 text-slate-300'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  {active ? '✓ ' : '+ '}
                  {p}
                </button>
              );
            })}
          </div>
          {(editingNoteId === product.id || note) && (
            <input
              value={note || ''}
              onChange={(e) => onUpdatePreferences(product.id, preferences || [], e.target.value)}
              placeholder="Kitchen note (e.g. extra hot, pack separately)..."
              className={`w-full h-8 rounded-lg border px-2.5 text-[11px] font-semibold focus:outline-none focus:border-[#0C831F] ${
                isDark
                  ? 'bg-[#0D1016] border-white/15 text-white placeholder:text-slate-500'
                  : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
              }`}
            />
          )}
        </div>
      )}
    </div>
  );

  return (
    <AnimatePresence>
      {open && (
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
            className={`w-full max-w-[430px] min-h-dvh flex flex-col justify-between overflow-y-auto ${
              isDark ? 'bg-[#0D1016] text-white' : 'bg-[#F4F6F8] text-[#0F172A]'
            }`}
          >
            {placedOrder && showLiveTracker ? (
              <BlinkitOrderTracker
                theme={theme}
                order={placedOrder}
                journey={journey}
                products={products}
                onClose={() => {
                  setPlacedOrder(null);
                  setShowLiveTracker(false);
                  (onBackToHome || onClose)();
                }}
                onOpenContact={
                  onOpenContact
                    ? () => {
                        setPlacedOrder(null);
                        setShowLiveTracker(false);
                        onClose();
                        onOpenContact();
                      }
                    : undefined
                }
                onOrderUpdated={(upd) => {
                  setPlacedOrder(upd);
                  onOrderUpdated?.(upd);
                }}
                primaryCtaLabel="Back to Home Screen"
                onPrimaryCta={() => {
                  setPlacedOrder(null);
                  setShowLiveTracker(false);
                  (onBackToHome || onClose)();
                }}
              />
            ) : placedOrder ? (
              /* ---------------- Instant "Order Confirmed!" Stamp -> Auto-Transitions into Live Tracker ---------------- */
              <div
                className={`min-h-dvh flex flex-col items-center justify-center p-6 text-center ${
                  isDark
                    ? 'bg-gradient-to-b from-[#0C2616] via-[#0D1016] to-[#0D1016]'
                    : 'bg-gradient-to-b from-[#E3FCEB] via-[#F7FBF8] to-[#FFFFFF]'
                }`}
              >
                <motion.div
                  initial={{ scale: 0, rotate: -18 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 16 }}
                  className="w-24 h-24 rounded-full bg-[#0C831F] text-white flex items-center justify-center shadow-[0_14px_34px_rgba(12,131,31,0.38)] ring-8 ring-emerald-500/15"
                >
                  <CheckCircle2 className="w-12 h-12" />
                </motion.div>

                <span className="mt-5 inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-[#0C831F] bg-emerald-500/15 px-3 py-1 rounded-full">
                  <Sparkles className="w-3.5 h-3.5" />
                  {placedOrder.order_code} • Confirmed
                </span>
                <h2 className="mt-3 text-[28px] font-black tracking-tight">Order Confirmed</h2>
                <p
                  className={`mt-1.5 text-[13px] max-w-[290px] leading-relaxed font-semibold ${
                    isDark ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  Opening live ANVT tracking for Coach{' '}
                  <strong className="text-[#0C831F]">
                    {placedOrder.coach}, Seat {placedOrder.seat_number}
                  </strong>
                  ...
                </p>

                <div className="mt-6 w-full max-w-[280px]">
                  <motion.button
                    whileTap={{ scale: 0.97, y: 1 }}
                    onClick={() => setShowLiveTracker(true)}
                    className="w-full h-[50px] rounded-[18px] bg-[#0C831F] hover:bg-[#0A6F1A] border border-[#075813] border-b-[4px] border-b-[#05450E] text-white font-black text-[14.5px] shadow-[0_10px_24px_rgba(12,131,31,0.3)] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Navigation className="w-4 h-4 fill-white" />
                    <span>Track Order Live</span>
                  </motion.button>
                </div>
              </div>
            ) : (
              /* ---------------- Bistro / Blinkit Exact Checkout Layout (Image 10) ---------------- */
              <>
                <div>
                  {/* Top Bar: ← Checkout & Share Pill */}
                  <div
                    className={`sticky top-0 z-10 px-4 py-3.5 border-b flex items-center justify-between ${
                      isDark
                        ? 'bg-[#0D1016]/95 border-white/[0.06]'
                        : 'bg-white/95 border-slate-200/70'
                    } backdrop-blur-md`}
                  >
                    <div className="flex items-center gap-3">
                      <button
                        onClick={onClose}
                        className="w-8 h-8 rounded-full hover:bg-black/5 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowLeft className="w-5 h-5" />
                      </button>
                      <h2 className="text-[17px] font-extrabold">Checkout</h2>
                    </div>

                    <button
                      onClick={handleShareCart}
                      className={`px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                        isDark
                          ? 'bg-[#171B24] border-white/15 text-white'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Share</span>
                    </button>
                  </div>

                  <div className="p-3.5 space-y-3.5">
                    {/* Grouped Cart Items Card (Essentials vs RailQuick Cafe separated cleanly when mixed) */}
                    <div
                      className={`rounded-[22px] border p-4 shadow-2xs ${
                        isDark
                          ? 'bg-[#161B24] border-white/[0.07]'
                          : 'bg-white border-slate-200/70'
                      }`}
                    >
                      <div className="flex items-center gap-3 pb-3 border-b border-slate-500/10">
                        <div className="w-9 h-9 rounded-full bg-emerald-500/15 text-[#0C831F] flex items-center justify-center shrink-0">
                          <Clock className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-[15px] font-black leading-tight">
                            Delivery at ANVT halt
                          </p>
                          <p className="text-xs text-slate-400 font-semibold">
                            {totalCount} {totalCount === 1 ? 'item' : 'items'} • {journey.trainName}
                          </p>
                        </div>
                      </div>

                      {/* Essentials Group */}
                      {essentialItems.length > 0 && (
                        <div className="pt-2.5">
                          <div className="flex items-center justify-between mb-1">
                            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-[#0C831F] bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
                              <ShoppingBag className="w-3 h-3" />
                              RailQuick Essentials
                            </span>
                            <span className="text-[10.5px] font-semibold text-slate-400">
                              At ANVT Store
                            </span>
                          </div>
                          <div className="divide-y divide-slate-500/10">
                            {essentialItems.map(renderCartItemRow)}
                          </div>
                        </div>
                      )}

                      {/* RailQuick Cafe Group (Highlighted Bistro Header Badge) */}
                      {cafeItems.length > 0 && (
                        <div
                          className={
                            essentialItems.length > 0
                              ? 'pt-3 mt-2 border-t-2 border-dashed border-emerald-500/20'
                              : 'pt-2.5'
                          }
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-white bg-[#0C831F] px-2.5 py-1 rounded-full shadow-2xs">
                              <Coffee className="w-3.5 h-3.5" />
                              RailQuick Cafe
                            </span>
                            <span className="text-[10.5px] font-bold text-[#0C831F]">
                              Cooked Fresh • ANVT Kitchen
                            </span>
                          </div>
                          <div className="divide-y divide-slate-500/10">
                            {cafeItems.map(renderCartItemRow)}
                          </div>
                        </div>
                      )}

                      {activeTrainOrdersCount > 0 && (
                        <div
                          className={`mt-2 mb-2 rounded-xl border px-3 py-2 flex items-center gap-2 text-[11px] font-bold ${
                            isDark
                              ? 'bg-sky-500/15 border-sky-400/25 text-sky-200'
                              : 'bg-sky-50 border-sky-200 text-sky-800'
                          }`}
                        >
                          <TrainFront className="w-3.5 h-3.5 shrink-0 text-sky-500" />
                          <span>
                            Delivered together with your active train order{activeTrainOrdersCount > 1 ? 's' : ''} at ANVT halt
                          </span>
                        </div>
                      )}

                      {essentialItems.length > 0 && cafeItems.length > 0 && (
                        <div className="mt-2 mb-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 flex items-center gap-2 text-[11px] font-bold text-[#0C831F]">
                          <Truck className="w-3.5 h-3.5 shrink-0" />
                          <span>Delivered together to your seat in one combined payment</span>
                        </div>
                      )}

                      <button
                        onClick={onClose}
                        className="w-full pt-3 border-t border-slate-500/10 text-center text-xs font-extrabold text-[#0C831F] cursor-pointer"
                      >
                        + Add more items
                      </button>
                    </div>

                    {/* Card 2: Sustainability Cutlery Toggle (ONLY shown when Cafe food is ordered!) */}
                    {cafeItems.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSkipCutlery((v) => !v)}
                        className={`w-full rounded-[20px] border p-3.5 flex items-center justify-between text-left cursor-pointer ${
                          isDark
                            ? 'bg-[#161B24] border-white/[0.07]'
                            : 'bg-white border-slate-200/70'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-[#0C831F] flex items-center justify-center shrink-0">
                            <Utensils className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-[13px] font-extrabold">Don&apos;t send cutlery</p>
                            <p className="text-[11px] text-slate-400">
                              Choose sustainability: skip the extras
                            </p>
                          </div>
                        </div>
                        <div
                          className={`w-5 h-5 rounded-md border-2 flex items-center justify-center ${
                            skipCutlery
                              ? 'bg-[#0C831F] border-[#0C831F] text-white'
                              : 'border-slate-300'
                          }`}
                        >
                          {skipCutlery && <span className="text-xs font-black">✓</span>}
                        </div>
                      </button>
                    )}

                    {/* YOU MIGHT ALSO LIKE — Category Filterable Recommendations */}
                    {products.some((p) => !cart[p.id]) && (
                      <div className="pt-1 space-y-2.5">
                        <div className="flex items-center justify-between px-1">
                          <span className="text-[12.5px] font-black uppercase tracking-wide text-[#0C831F]">
                            You might also like
                          </span>
                          <span className="text-[10.5px] font-semibold text-slate-400">
                            Browse categories →
                          </span>
                        </div>

                        {/* Interactive Category Tabs Inside Checkout Upsells */}
                        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                          {(
                            [
                              { id: 'all', label: 'All Picks' },
                              { id: 'water-drinks', label: 'Drinks' },
                              { id: 'snacks', label: 'Snacks' },
                              { id: 'cafe', label: 'RailQuick Cafe' },
                              { id: 'medicines', label: 'Meds & Care' },
                            ] as const
                          )
                            .filter((tab) => tab.id !== 'cafe' || storeSettings.is_open)
                            .map((tab) => {
                            const active = upsellCat === tab.id;
                            return (
                              <button
                                key={tab.id}
                                type="button"
                                onClick={() => setUpsellCat(tab.id)}
                                className={`shrink-0 px-3 py-1 rounded-full text-[10.5px] font-extrabold border cursor-pointer transition-colors ${
                                  active
                                    ? 'bg-[#0C831F] border-[#075813] text-white'
                                    : isDark
                                    ? 'bg-[#161B24] border-white/10 text-slate-300'
                                    : 'bg-white border-slate-200 text-slate-600'
                                }`}
                              >
                                {tab.label}
                              </button>
                            );
                          })}
                        </div>

                        {upsells.length > 0 && (
                          <div className="grid grid-cols-3 gap-2">
                            {upsells.map((p) => (
                              <div
                                key={p.id}
                                className={`rounded-2xl border p-1.5 pb-2 flex flex-col ${
                                  isDark
                                    ? 'bg-[#161B24] border-white/[0.07]'
                                    : 'bg-white border-slate-200/70 shadow-2xs'
                                }`}
                              >
                                <div
                                  className={`relative aspect-square rounded-xl overflow-hidden flex items-center justify-center ${
                                    isDark ? 'bg-white/[0.04]' : 'bg-slate-50'
                                  }`}
                                >
                                  <img
                                    src={p.image_url}
                                    alt={p.name}
                                    loading="lazy"
                                    decoding="async"
                                    className={
                                      p.mode === 'cafe'
                                        ? 'w-full h-full object-cover'
                                        : 'h-[78%] w-[78%] object-contain'
                                    }
                                  />
                                  <button
                                    type="button"
                                    onClick={() => onAddProduct(p)}
                                    aria-label={`Add ${p.name}`}
                                    className="absolute bottom-1 right-1 w-6 h-6 rounded-lg bg-white border border-[#0C831F] border-b-[2.5px] text-[#0C831F] font-black text-sm leading-none flex items-center justify-center shadow-xs cursor-pointer active:scale-90 transition-transform"
                                  >
                                    +
                                  </button>
                                </div>
                                <div className="mt-1.5 px-0.5">
                                  <p className="text-[10.5px] font-bold line-clamp-2 leading-tight min-h-[26px]">
                                    {p.name}
                                  </p>
                                  <p className="text-[9.5px] font-semibold text-slate-400 truncate mt-0.5">
                                    {p.unit}
                                  </p>
                                  <div className="flex items-center gap-1 mt-0.5">
                                    <span className="text-[11.5px] font-black">₹{p.price}</span>
                                    {p.mrp > p.price && (
                                      <span className="text-[9.5px] text-slate-400 line-through">
                                        ₹{p.mrp}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Authentic Indian Store Paper Receipt Bill Card (No $ Dollar Receipt icon!) */}
                    <div
                      className={`rounded-[22px] border p-4 space-y-2.5 text-xs ${
                        isDark
                          ? 'bg-[#161B24] border-white/[0.08]'
                          : 'bg-white border-slate-200/80 shadow-xs'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-dashed border-slate-500/20">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-lg bg-emerald-500/15 text-[#0C831F] flex items-center justify-center">
                            <FileText className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-[14px] font-black tracking-tight">
                            Bill summary
                          </span>
                        </div>
                        {totalSavings > 0 && (
                          <span className="text-[10.5px] font-black bg-emerald-500/15 text-[#0C831F] px-2.5 py-0.5 rounded-full">
                            You save ₹{totalSavings}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        {totalSavings > 0 && (
                          <div className="flex justify-between text-slate-400 text-[11px]">
                            <span>MRP total</span>
                            <span className="line-through font-semibold">₹{mrpTotal}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-slate-500">
                          <span className="flex items-center gap-1.5 font-medium">
                            <ShoppingBag className="w-3.5 h-3.5 text-slate-400" /> Items total ({totalCount})
                          </span>
                          <span className={`font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                            ₹{itemTotal}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-500">
                          <span className="flex items-center gap-1.5 font-medium">
                            <Truck className="w-3.5 h-3.5 text-slate-400" /> Seat delivery charge
                          </span>
                          <span className="font-extrabold text-[#0C831F]">
                            {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-slate-500">
                          <span className="flex items-center gap-1.5 font-medium">
                            <span className="w-4 h-4 rounded-md bg-emerald-500/15 text-[#0C831F] inline-flex items-center justify-center shrink-0">
                              <ShieldCheck className="w-3 h-3" />
                            </span>
                            <span>Handling charge</span>
                          </span>
                          <span className="font-extrabold text-[#0C831F]">FREE</span>
                        </div>
                      </div>

                      <div className="border-t border-dashed border-slate-500/25 pt-2.5 flex justify-between items-center text-[15px] font-black">
                        <span>Grand total</span>
                        <span className="text-[#0C831F]">₹{grandTotal}</span>
                      </div>
                    </div>

                    {errorMsg && (
                      <p className="text-xs font-semibold text-red-500 bg-red-500/10 border border-red-500/25 rounded-xl px-3 py-2">
                        {errorMsg}
                      </p>
                    )}
                  </div>
                </div>

                {/* Pinned Bottom Seat Strip + Pay Using + Place Order Bistro Bar (Image 10 exact) */}
                <div
                  className={`sticky bottom-0 border-t ${
                    isDark ? 'bg-[#12161E] border-white/[0.08]' : 'bg-white border-slate-200'
                  }`}
                >
                  {/* Expandable Seat Editor when tapping Change */}
                  {editingSeat && (
                    <div
                      className={`px-4 py-3 border-b grid grid-cols-2 gap-2.5 ${
                        isDark ? 'bg-[#161B24] border-white/10' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">
                          Coach
                        </label>
                        <input
                          value={coach}
                          onChange={(e) => setCoach(e.target.value.toUpperCase())}
                          className={`w-full rounded-xl border px-3 py-1.5 text-sm font-bold focus:outline-none focus:border-[#0C831F] ${
                            isDark
                              ? 'bg-[#0D1016] border-white/15 text-white'
                              : 'bg-white border-slate-200 text-slate-900'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">
                          Seat / Berth
                        </label>
                        <input
                          value={seat}
                          onChange={(e) => setSeat(e.target.value)}
                          className={`w-full rounded-xl border px-3 py-1.5 text-sm font-bold focus:outline-none focus:border-[#0C831F] ${
                            isDark
                              ? 'bg-[#0D1016] border-white/15 text-white'
                              : 'bg-white border-slate-200 text-slate-900'
                          }`}
                        />
                      </div>
                    </div>
                  )}

                  {/* Image 10 "Delivering to ... Change" Strip */}
                  <div
                    className={`px-4 py-2.5 border-b flex items-center justify-between gap-2 ${
                      isDark ? 'border-white/[0.06]' : 'border-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-[#0C831F] flex items-center justify-center shrink-0">
                        <TrainFront className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[12px] font-extrabold truncate">
                          Delivering to <strong>Coach {coach}, Seat {seat}</strong>
                        </p>
                        <p className="text-[10.5px] text-slate-400 truncate">
                          #{journey.trainNumber} • {journey.trainName} (ANVT Halt)
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingSeat((v) => !v)}
                      className="text-xs font-extrabold text-[#0C831F] shrink-0 cursor-pointer px-2 py-1"
                    >
                      {editingSeat ? 'Done' : 'Change'}
                    </button>
                  </div>

                  <div className="px-4 py-3">
                    {anvtCutoff?.isOrderingClosed && (
                      <div
                        className={`mb-2.5 rounded-xl px-3 py-2 text-[11px] font-bold border flex items-center gap-2 ${
                          isDark
                            ? 'bg-amber-500/10 border-amber-500/25 text-amber-300'
                            : 'bg-amber-50 border-amber-200 text-amber-800'
                        }`}
                      >
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {anvtCutoff.cutoffReason ||
                            'Ordering closed — 15 min preparation buffer before ANVT arrival.'}
                        </span>
                      </div>
                    )}

                    {payOpen && (
                      <div className="mb-2.5 flex gap-2">
                        {(['UPI on Seat Delivery', 'Cash on Seat'] as const).map((m) => (
                          <button
                            key={m}
                            onClick={() => {
                              setPaymentMethod(m);
                              setPayOpen(false);
                            }}
                            className={`flex-1 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                              paymentMethod === m
                                ? 'bg-emerald-50 border-[#0C831F] text-[#0C831F]'
                                : 'border-slate-200 text-slate-500'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setPayOpen((v) => !v)}
                        className="text-left shrink-0 cursor-pointer"
                      >
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-0.5">
                          PAY USING <ChevronUp className="w-3 h-3" />
                        </span>
                        <p className="text-[12.5px] font-extrabold truncate max-w-[130px]">
                          {paymentMethod === 'UPI on Seat Delivery' ? 'UPI on Seat' : 'Cash on Seat'}
                        </p>
                      </button>

                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        disabled={placing || items.length === 0 || isOrderingBlocked}
                        onClick={handlePlaceOrder}
                        className={`flex-1 h-[52px] rounded-2xl px-4 flex items-center justify-between shadow-lg ${
                          isOrderingBlocked
                            ? 'bg-slate-600 border border-slate-500 border-b-[4px] border-b-slate-800 text-white cursor-not-allowed opacity-90'
                            : 'bg-[#0C831F] hover:bg-[#0A6F1A] border border-[#075813] border-b-[4px] border-b-[#05450E] text-white cursor-pointer disabled:opacity-60'
                        }`}
                      >
                        {anvtCutoff?.isOrderingClosed ? (
                          <div className="flex items-center justify-center gap-1.5 w-full">
                            <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                            <span className="text-[13px] font-black truncate">
                              {anvtCutoff.hasPassedAnvt ? 'Train crossed ANVT' : 'Ordering closed'}
                            </span>
                          </div>
                        ) : !storeSettings.is_open ? (
                          <div className="flex items-center justify-center gap-1.5 w-full">
                            <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                            <span className="text-[13px] font-black truncate">
                              Closed right now
                            </span>
                          </div>
                        ) : placing ? (
                          <div className="flex items-center justify-center gap-2 w-full">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span className="text-sm font-black">Placing Order...</span>
                          </div>
                        ) : (
                          <>
                            <div className="text-left leading-tight">
                              <span className="block text-[14px] font-black">₹{grandTotal}</span>
                              <span className="block text-[9px] font-bold text-emerald-100 uppercase">
                                TOTAL
                              </span>
                            </div>
                            <div className="flex items-center gap-1 text-[14.5px] font-black">
                              <span>Place Order</span>
                              <ChevronRight className="w-4 h-4" />
                            </div>
                          </>
                        )}
                      </motion.button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
