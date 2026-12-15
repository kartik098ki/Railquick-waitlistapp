import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  ChefHat,
  Clock,
  Coffee,
  Package,
  Phone,
  Share2,
  ShoppingBag,
  TrainFront,
  UserCheck,
  Headphones,
  MessageCircle,
  Loader2,
  XCircle,
  RotateCcw,
} from 'lucide-react';
import type { AppTheme, JourneyContext, OrderRecord, ProductItem } from '../types';
import { shareContentNative } from '../lib/supabase';

interface BlinkitOrderTrackerProps {
  theme: AppTheme;
  order: OrderRecord;
  siblingOrders?: OrderRecord[];
  journey?: JourneyContext;
  products?: ProductItem[];
  onClose: () => void;
  onSelectOrder?: (order: OrderRecord) => void;
  onOpenContact?: () => void;
  onOrderUpdated?: (order: OrderRecord) => void;
  primaryCtaLabel?: string;
  onPrimaryCta?: () => void;
}

export const BlinkitOrderTracker: React.FC<BlinkitOrderTrackerProps> = ({
  theme,
  order,
  siblingOrders = [],
  journey,
  products = [],
  onClose,
  onSelectOrder,
  onOpenContact,
  onOrderUpdated,
  primaryCtaLabel = 'Back to Home Screen',
  onPrimaryCta,
}) => {
  const isDark = theme === 'dark';
  const [markingDelivered, setMarkingDelivered] = useState(false);
  const [cancellingOrder, setCancellingOrder] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [cancelSecondsLeft, setCancelSecondsLeft] = useState<number>(0);
  const [tipAmount, setTipAmount] = useState<number>(() => {
    try {
      const saved = window.localStorage.getItem(`rq_tip_${order.order_code}`);
      return saved ? Number(saved) || 0 : 0;
    } catch {
      return 0;
    }
  });
  const [customTipOpen, setCustomTipOpen] = useState(false);
  const [customTipText, setCustomTipText] = useState('');

  const handleSelectTip = (amt: number) => {
    const next = tipAmount === amt ? 0 : amt;
    setTipAmount(next);
    setCustomTipOpen(false);
    try {
      window.localStorage.setItem(`rq_tip_${order.order_code}`, String(next));
    } catch {}
  };

  const liveStageIdx = useMemo(() => {
    const st = String(order.status || '').toLowerCase();
    if (st === 'cancelled') return 0;
    if (st === 'delivered' || st === 'completed') return 4;
    if (st === 'at_coach') return 3;
    if (st === 'out_for_delivery' || st === 'dispatched') return 2;
    if (st === 'preparing' || st === 'packed') return 1;
    if (journey?.serviceability?.anvtStatus === 'current') return 2;
    return 1;
  }, [order.status, journey?.serviceability?.anvtStatus]);

  const isCancelled = String(order.status || '').toLowerCase() === 'cancelled';
  const isDelivered = liveStageIdx === 4;

  // 10-minute self-cancellation window tracker for instant refund eligibility
  useEffect(() => {
    const computeCancelWindow = () => {
      if (isDelivered || isCancelled) {
        setCancelSecondsLeft(0);
        return;
      }
      const createdMs = Date.parse(order.created_at || '');
      if (!Number.isFinite(createdMs)) {
        setCancelSecondsLeft(0);
        return;
      }
      const expiresMs = createdMs + 10 * 60 * 1000;
      const secsLeft = Math.max(0, Math.floor((expiresMs - Date.now()) / 1000));
      setCancelSecondsLeft(secsLeft);
    };
    computeCancelWindow();
    const timer = setInterval(computeCancelWindow, 1000);
    return () => clearInterval(timer);
  }, [order.created_at, isDelivered, isCancelled]);

  const formattedCancelLeft = `${String(Math.floor(cancelSecondsLeft / 60)).padStart(2, '0')}:${String(
    cancelSecondsLeft % 60
  ).padStart(2, '0')}`;

  const anvtTimelinePt = useMemo(() => {
    const timeline = journey?.timeline || [];
    return timeline.find(
      (pt) =>
        pt.type !== 'intermediate' &&
        (pt.stationCode?.toUpperCase() === 'ANVT' ||
          pt.stationName?.toUpperCase().includes('ANAND VIHAR'))
    );
  }, [journey?.timeline]);

  const rawAnvtClock =
    anvtTimelinePt?.arrival?.actual && anvtTimelinePt.arrival.actual !== '--'
      ? anvtTimelinePt.arrival.actual
      : anvtTimelinePt?.arrival?.scheduled && anvtTimelinePt.arrival.scheduled !== '--'
      ? anvtTimelinePt.arrival.scheduled
      : journey?.serviceability?.anvtStopDetails?.arrival &&
        journey.serviceability.anvtStopDetails.arrival !== '--'
      ? journey.serviceability.anvtStopDetails.arrival
      : journey?.serviceability?.anvtStopDetails?.departure || '';

  const anvtArrival = rawAnvtClock && rawAnvtClock !== '--' ? rawAnvtClock : 'scheduled halt';
  const delayNote = anvtTimelinePt?.arrival?.delay || '';
  const [countdownLabel, setCountdownLabel] = useState<string>('');

  useEffect(() => {
    const computeCountdown = () => {
      if (order.status === 'delivered') {
        setCountdownLabel(`Delivered at Coach ${order.coach}, Seat ${order.seat_number}`);
        return;
      }
      if (journey?.serviceability?.anvtStatus === 'current') {
        setCountdownLabel(`At ${order.station_code} Platform • Dispatching Now`);
        return;
      }
      const match = String(anvtArrival).match(/(\d{1,2}):(\d{2})/);
      if (!match) {
        setCountdownLabel(`Scheduled for ${order.station_code} Halt`);
        return;
      }
      const now = new Date();
      const target = new Date(now);
      target.setHours(Number(match[1]), Number(match[2]), 0, 0);
      if (target.getTime() <= now.getTime()) {
        target.setDate(target.getDate() + 1);
      }
      const diffSec = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
      const hrs = Math.floor(diffSec / 3600);
      const mins = Math.floor((diffSec % 3600) / 60);
      const secs = diffSec % 60;
      const pad = (n: number) => String(n).padStart(2, '0');
      const clockTag = `${match[1].padStart(2, '0')}:${match[2]}`;
      const timerStr =
        hrs > 0 ? `${hrs}h ${pad(mins)}m ${pad(secs)}s` : `${pad(mins)}m ${pad(secs)}s`;
      const delaySuffix =
        delayNote && delayNote !== '--' && !delayNote.toLowerCase().includes('on time')
          ? ` (${delayNote})`
          : '';
      setCountdownLabel(`${order.station_code} @ ${clockTag}${delaySuffix} • In ${timerStr}`);
    };

    computeCountdown();
    const timer = setInterval(computeCountdown, 1000);
    return () => clearInterval(timer);
  }, [
    anvtArrival,
    delayNote,
    journey?.serviceability?.anvtStatus,
    order.coach,
    order.seat_number,
    order.station_code,
    order.status,
  ]);

  const productModeMap = useMemo(() => {
    const map = new Map<string, 'essentials' | 'cafe'>();
    products.forEach((p) => {
      map.set(p.id, p.mode === 'cafe' ? 'cafe' : 'essentials');
    });
    return map;
  }, [products]);

  const { essentialItems, cafeItems } = useMemo(() => {
    const ess: typeof order.items = [];
    const cafe: typeof order.items = [];
    for (const item of order.items) {
      const m =
        item.mode ||
        productModeMap.get(item.id) ||
        (item.id.startsWith('cafe-') ? 'cafe' : 'essentials');
      if (m === 'cafe') cafe.push(item);
      else ess.push(item);
    }
    return { essentialItems: ess, cafeItems: cafe };
  }, [order.items, productModeMap]);

  // Animated dynamic real visual slides tailored strictly to what the user ordered!
  const visualSlides = useMemo(() => {
    const orderedThumbs = order.items.map((it) => ({
      img: it.image_url,
      title: it.name,
      isCafe:
        (it.mode || productModeMap.get(it.id) || (it.id.startsWith('cafe-') ? 'cafe' : 'essentials')) ===
        'cafe',
    }));

    const hasEss = essentialItems.length > 0;
    const hasCafe = cafeItems.length > 0;

    if (hasEss && hasCafe) {
      return [
        {
          backdrop: '/assets/tracking-packed.jpg',
          fallback: '/assets/tracking-preparing.jpg',
          isCutout: true,
          stageTag: 'Packing Essentials',
          badge: 'ESSENTIALS • SEALING PARCEL',
          title: `Packing ${essentialItems.length} essential item${essentialItems.length > 1 ? 's' : ''} cleanly at ${order.station_code} hub`,
          cutouts: essentialItems.slice(0, 3).map((i) => i.image_url),
        },
        {
          backdrop: '/assets/tracking-preparing.jpg',
          fallback: cafeItems[0]?.image_url || '/cafe/masala-chai.jpg',
          isCutout: false,
          stageTag: 'Fresh Kitchen Prep',
          badge: 'RAILQUICK CAFE • PREPARING HOT',
          title: `Preparing fresh ${cafeItems[0]?.name || 'cafe bites'} in our ANVT kitchen`,
          cutouts: [],
        },
        {
          backdrop: '/assets/tracking-dispatched.jpg',
          fallback: '/assets/tracking-packed.jpg',
          isCutout: true,
          stageTag: 'Runner Out',
          badge: 'INSULATED BAG • PLATFORM DISPATCH',
          title: `Runner carrying sealed bags to Coach ${order.coach}, Seat ${order.seat_number}`,
          cutouts: orderedThumbs.slice(0, 3).map((x) => x.img),
        },
        {
          backdrop: '/assets/tracking-delivered.jpg',
          fallback: '/assets/pnr-hero.jpg',
          isCutout: false,
          stageTag: isDelivered ? 'Delivered' : 'Seat Handover',
          badge: isDelivered ? '✓ DELIVERED TO BERTH' : 'COACH BERTH HANDOVER',
          title: isDelivered
            ? `Order delivered directly to Coach ${order.coach}, Seat ${order.seat_number}`
            : `Arriving directly at Coach ${order.coach}, Seat ${order.seat_number} during ${order.station_code} halt`,
          cutouts: [],
        },
      ];
    }

    if (hasCafe) {
      return [
        {
          backdrop: '/assets/tracking-preparing.jpg',
          fallback: cafeItems[0]?.image_url || '/cafe/samosa.jpg',
          isCutout: false,
          stageTag: 'Preparing Fresh',
          badge: 'ANVT KITCHEN • PREPARING HOT',
          title: `Preparing fresh ${cafeItems[0]?.name || 'order'} before ${order.station_code} arrival`,
          cutouts: [],
        },
        {
          backdrop: '/assets/tracking-packed.jpg',
          fallback: '/assets/tracking-preparing.jpg',
          isCutout: false,
          stageTag: 'Packed & Sealed',
          badge: 'TAMPER-SEALED HOT PACK',
          title: `Sealing insulated thermal bag for Coach ${order.coach}, Seat ${order.seat_number}`,
          cutouts: [],
        },
        {
          backdrop: '/assets/tracking-dispatched.jpg',
          fallback: '/assets/tracking-packed.jpg',
          isCutout: false,
          stageTag: 'Runner Out',
          badge: 'DISPATCHED TO ANVT PLATFORM',
          title: `Runner heading along platform for ${order.train_name} halt`,
          cutouts: [],
        },
        {
          backdrop: '/assets/tracking-delivered.jpg',
          fallback: '/assets/pnr-hero.jpg',
          isCutout: false,
          stageTag: isDelivered ? 'Delivered' : 'Seat Handover',
          badge: isDelivered ? '✓ DELIVERED TO BERTH' : 'COACH BERTH HANDOVER',
          title: isDelivered
            ? `Delivered cleanly at Coach ${order.coach}, Seat ${order.seat_number}`
            : `Arriving straight at Coach ${order.coach}, Seat ${order.seat_number}`,
          cutouts: [],
        },
      ];
    }

    // Pure Essentials order -> Real parcel packing, runner courier & coach delivery photos
    return [
      {
        backdrop: '/assets/tracking-packed.jpg',
        fallback: '/assets/tracking-preparing.jpg',
        isCutout: true,
        stageTag: 'Packing Order',
        badge: 'STORE • SEALING PARCEL',
        title: `Picking & tamper-sealing ${essentialItems.length} item${essentialItems.length > 1 ? 's' : ''} at ${order.station_code} hub`,
        cutouts: essentialItems.slice(0, 3).map((i) => i.image_url),
      },
      {
        backdrop: '/assets/tracking-dispatched.jpg',
        fallback: '/assets/tracking-packed.jpg',
        isCutout: true,
        stageTag: 'Runner Out',
        badge: 'THERMAL BAG • PLATFORM DISPATCH',
        title: `Runner walking with sealed bag for Coach ${order.coach}, Seat ${order.seat_number}`,
        cutouts: essentialItems.slice(0, 3).map((i) => i.image_url),
      },
      {
        backdrop: '/assets/tracking-dispatched.jpg',
        fallback: '/assets/tracking-delivered.jpg',
        isCutout: true,
        stageTag: 'At ANVT Platform',
        badge: 'TRACKSIDE PLATFORM WAIT',
        title: `Runner positioned at ANVT platform for #${order.train_number} arrival`,
        cutouts: essentialItems.slice(0, 3).map((i) => i.image_url),
      },
      {
        backdrop: '/assets/tracking-delivered.jpg',
        fallback: '/assets/pnr-hero.jpg',
        isCutout: true,
        stageTag: isDelivered ? 'Delivered' : 'Coach Handover',
        badge: isDelivered ? '✓ DELIVERED TO BERTH' : 'DELIVERED TO SEAT',
        title: `Handover directly at Coach ${order.coach}, Seat ${order.seat_number}`,
        cutouts: essentialItems.slice(0, 2).map((i) => i.image_url),
      },
    ];
  }, [order.items, order.coach, order.seat_number, order.station_code, order.train_number, order.train_name, essentialItems, cafeItems, productModeMap, isDelivered]);

  const [slideIdx, setSlideIdx] = useState(isDelivered ? 3 : 0);
  useEffect(() => {
    if (isDelivered) {
      setSlideIdx(visualSlides.length - 1);
      return;
    }
    const t = setInterval(() => {
      setSlideIdx((i) => (i + 1) % visualSlides.length);
    }, 3400);
    return () => clearInterval(t);
  }, [visualSlides.length, isDelivered]);

  const currentSlide = visualSlides[slideIdx] || visualSlides[0];

  const stageInfo = [
    {
      headline: 'Order Confirmed',
      sub: `Synced to ${order.train_name} • ${order.station_code}`,
      eta: anvtArrival !== 'scheduled halt' ? `Halt ${anvtArrival}` : 'At ANVT Halt',
    },
    {
      headline: cafeItems.length > 0 ? 'Preparing Food & Packing Order' : 'Packing Your Essentials',
      sub: `Timed 15 mins before ${order.station_code} arrival (${anvtArrival})`,
      eta: anvtArrival !== 'scheduled halt' ? `At ${anvtArrival}` : 'Synced to GPS',
    },
    {
      headline: 'Train Arrived at ANVT • Runner Ready',
      sub: 'Runner heading straight toward your coach position',
      eta: 'Arriving soon',
    },
    {
      headline: 'Runner Inside Your Coach',
      sub: `Delivering to Coach ${order.coach}, Seat ${order.seat_number}`,
      eta: '2 mins away',
    },
    {
      headline: 'Delivered to Your Seat',
      sub: 'Enjoy your journey with RailQuick!',
      eta: 'Delivered',
    },
  ][liveStageIdx];

  const milestones = [
    {
      title: 'Order confirmed & payment locked',
      sub: `${order.order_code} • ${order.payment_method}`,
      Icon: CheckCircle2,
    },
    {
      title: 'Synced with live train GPS',
      sub: `Tracking #${order.train_number} towards ${order.station_code}`,
      Icon: TrainFront,
    },
    {
      title: cafeItems.length > 0 ? 'Kitchen prep + Essentials packing' : 'Store packing started',
      sub: `Timed 15m prior to halt (${anvtArrival})`,
      Icon: cafeItems.length > 0 ? ChefHat : Package,
    },
    {
      title: `Seat handover at Coach ${order.coach}, Seat ${order.seat_number}`,
      sub: 'Runner meets directly inside your coach berth',
      Icon: UserCheck,
    },
  ];

  const handleMarkDelivered = async () => {
    if (markingDelivered || isDelivered) return;
    setMarkingDelivered(true);
    try {
      const targetId = order.id || order.order_code;
      const res = await fetch(`/api/orders/${encodeURIComponent(targetId)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'delivered' }),
      });
      const json = await res.json();
      if (json.success && onOrderUpdated) {
        onOrderUpdated({ ...order, ...(json.order || {}), status: 'delivered' });
      } else if (onOrderUpdated) {
        onOrderUpdated({ ...order, status: 'delivered' });
      }
    } catch {
      onOrderUpdated?.({ ...order, status: 'delivered' });
    } finally {
      setMarkingDelivered(false);
    }
  };

  const handleCancelOrder = async () => {
    if (cancellingOrder || isDelivered || isCancelled || cancelSecondsLeft <= 0) return;
    setCancellingOrder(true);
    try {
      const targetId = order.id || order.order_code;
      const res = await fetch(`/api/orders/${encodeURIComponent(targetId)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cancelled' }),
      });
      const json = await res.json();
      if (json.success && onOrderUpdated) {
        onOrderUpdated({ ...order, ...(json.order || {}), status: 'cancelled' });
      } else if (onOrderUpdated) {
        onOrderUpdated({ ...order, status: 'cancelled' });
      }
      setConfirmCancelOpen(false);
    } catch {
      onOrderUpdated?.({ ...order, status: 'cancelled' });
      setConfirmCancelOpen(false);
    } finally {
      setCancellingOrder(false);
    }
  };

  const handleShareTracking = async () => {
    const text = `Tracking RailQuick Order ${order.order_code} on ${order.train_name} (${order.train_number}) — Coach ${order.coach}, Seat ${order.seat_number} arriving at ${order.station_code}.`;
    await shareContentNative({
      title: `RailQuick Order ${order.order_code}`,
      text,
    });
  };

  return (
    <div
      className={`min-h-dvh w-full flex flex-col justify-between ${
        isDark ? 'bg-[#0C0F14] text-white' : 'bg-[#F3F5F7] text-[#0F172A]'
      }`}
    >
      <div>
        {/* Blinkit Vibrant Status Header (Emerald for Active/Delivered, Rose-Amber for Cancelled) */}
        <div
          className={`${
            isCancelled
              ? 'bg-gradient-to-b from-[#9F1239] via-[#BE123C] to-[#9F1239]'
              : 'bg-gradient-to-b from-[#076D19] via-[#0C831F] to-[#119627]'
          } text-white px-4 pt-3.5 pb-6 rounded-b-[26px] shadow-md`}
        >
          <div className="flex items-center justify-between">
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider bg-black/25 px-3 py-1 rounded-full">
              {isCancelled ? (
                <XCircle className="w-3.5 h-3.5 text-rose-200" />
              ) : isDelivered ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#4ADE80]" />
              ) : (
                <span className="w-2 h-2 rounded-full bg-[#4ADE80] animate-ping" />
              )}
              {isCancelled ? 'Order Cancelled' : isDelivered ? 'Order Delivered' : 'Order Live Status'}
            </span>
            <button
              onClick={handleShareTracking}
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur flex items-center justify-center cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 text-center px-2">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-white/90">
              {isCancelled
                ? `Refund Initiated • ₹${order.grand_total}`
                : countdownLabel || stageInfo.eta}
            </p>
            <motion.h2
              initial={{ y: 6, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="mt-1 text-[19.5px] font-black tracking-tight leading-snug"
            >
              {isCancelled
                ? `Order ${order.order_code} Cancelled`
                : isDelivered
                ? `Delivered to Coach ${order.coach}, Seat ${order.seat_number}`
                : `Delivering at ${order.station_code} to Coach ${order.coach}, Seat ${order.seat_number}`}
            </motion.h2>
            <p className="mt-1 text-[12px] font-bold text-white/90 truncate">
              {order.train_name} (#{order.train_number})
            </p>
          </div>
        </div>

        <div className="px-4 mt-3.5 space-y-3.5 pb-6">
          {/* Unified Bundled ANVT Arrival Card when multiple active orders share the halt */}
          {siblingOrders.length > 0 && !isCancelled && (
            <div
              className={`rounded-[22px] border p-3.5 space-y-2.5 shadow-xs ${
                isDark
                  ? 'bg-[#111F17] border-emerald-500/30 text-white'
                  : 'bg-white border-emerald-200/90 text-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-[#0C831F] shrink-0" />
                  <p className="text-[12.5px] font-black tracking-tight truncate">
                    Arriving Together at {order.station_code}
                  </p>
                </div>
                <span className="shrink-0 text-[10px] font-black text-[#0C831F] bg-emerald-500/12 px-2.5 py-0.5 rounded-full">
                  {siblingOrders.length + 1} Orders
                </span>
              </div>
              <p className={`text-[11.5px] font-semibold leading-snug ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                Both deliveries are packed and handed over together at Coach {order.coach}, Seat {order.seat_number}.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {[order, ...siblingOrders].map((ordItem) => {
                  const isCurrentOrd = ordItem.order_code === order.order_code;
                  return (
                    <button
                      key={ordItem.order_code}
                      type="button"
                      onClick={() => !isCurrentOrd && onSelectOrder?.(ordItem)}
                      className={`px-2.5 py-1 rounded-xl text-[10.5px] font-black border cursor-pointer transition-colors ${
                        isCurrentOrd
                          ? 'bg-[#0C831F] border-[#075813] text-white shadow-2xs'
                          : isDark
                          ? 'bg-white/8 border-white/12 text-emerald-300 hover:bg-white/12'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-emerald-300'
                      }`}
                    >
                      {ordItem.order_code} • ₹{ordItem.grand_total}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Clean Milestone Stage Progress Card (No verbose Live Order Timeline label) */}
          <div
            className={`rounded-[24px] border p-4 space-y-3.5 ${
              isDark ? 'bg-[#141923] border-white/[0.1] shadow-lg' : 'bg-white border-slate-200/80 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className={`text-[13px] font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {isCancelled
                  ? `Cancelled • Refund of ₹${order.grand_total} initiated`
                  : stageInfo.headline}
              </p>
              <span className="text-[11px] font-black text-[#0C831F] bg-emerald-500/15 border border-emerald-500/25 px-2.5 py-1 rounded-full shrink-0">
                {order.order_code}
              </span>
            </div>

            {isCancelled ? (
              <div className="rounded-xl bg-rose-500/10 border border-rose-400/30 p-3 flex items-center gap-2.5 text-rose-500 text-xs font-bold">
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>
                  Refund of ₹{order.grand_total} via {order.payment_method} has been initiated cleanly.
                </span>
              </div>
            ) : (
              milestones.map((m, i) => {
                const completed = i <= liveStageIdx;
                const isCurrent = i === liveStageIdx;
                const Icon = m.Icon;
                return (
                  <div key={m.title} className="flex items-start gap-3 relative">
                    {i < milestones.length - 1 && (
                      <span
                        className={`absolute left-[13px] top-7 bottom-[-14px] w-[2px] ${
                          i < liveStageIdx
                            ? 'bg-[#0C831F]'
                            : isDark
                            ? 'bg-white/10'
                            : 'bg-slate-200'
                        }`}
                      />
                    )}
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 relative z-10 ${
                        completed
                          ? 'bg-[#0C831F] text-white shadow-xs'
                          : isDark
                          ? 'bg-white/10 text-slate-400 border border-white/10'
                          : 'bg-slate-100 text-slate-400'
                      } ${isCurrent ? 'ring-4 ring-[#0C831F]/25' : ''}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`text-[12.5px] font-extrabold leading-tight ${
                            completed
                              ? isDark
                                ? 'text-white'
                                : 'text-slate-900'
                              : isDark
                              ? 'text-slate-400'
                              : 'text-slate-500'
                          }`}
                        >
                          {m.title}
                        </p>
                        <span
                          className={`shrink-0 text-[9.5px] font-black uppercase px-2 py-0.5 rounded-full ${
                            isCurrent
                              ? 'bg-emerald-500/20 text-[#4ADE80] border border-emerald-500/30'
                              : completed
                              ? isDark
                                ? 'bg-white/10 text-emerald-300'
                                : 'bg-emerald-50 text-[#0C831F]'
                              : isDark
                              ? 'bg-white/[0.05] text-slate-500'
                              : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          {isCurrent ? 'Active' : completed ? 'Done' : 'Next'}
                        </span>
                      </div>
                      <p className="text-[10.5px] text-slate-400 leading-snug mt-0.5">{m.sub}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Clean Real Photo Showcase — zero giant cutouts obstructing photo, GPU crossfade */}
          <div
            className={`rounded-[24px] overflow-hidden border shadow-sm relative h-[176px] ${
              isDark ? 'bg-[#11161E] border-white/10' : 'bg-[#072917] border-emerald-200/70'
            }`}
          >
            {visualSlides.map((slide, idx) => (
              <div
                key={`${slide.stageTag}-${idx}`}
                className={`absolute inset-0 transition-opacity duration-500 ${
                  idx === slideIdx ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none z-0'
                }`}
              >
                <img
                  src={slide.backdrop}
                  alt={slide.badge}
                  onError={(e) => {
                    if (slide.fallback && e.currentTarget.src !== window.location.origin + slide.fallback) {
                      e.currentTarget.src = slide.fallback;
                    }
                  }}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
              </div>
            ))}

            <div className="relative z-20 h-full p-4 flex flex-col justify-between text-white">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#C7F938] text-[#052613] text-[9.5px] font-black uppercase tracking-wider shadow-xs">
                  {currentSlide.badge}
                </span>
                <span className="text-[10px] font-bold text-white/95 bg-black/45 px-2.5 py-0.5 rounded-full backdrop-blur-xs">
                  #{order.train_number} • {order.station_code}
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex items-end justify-between gap-3">
                  <p className="text-[13.5px] font-black leading-snug drop-shadow-sm line-clamp-2 flex-1">
                    {currentSlide.title}
                  </p>
                  {currentSlide.cutouts.length > 0 && (
                    <div className="flex items-center -space-x-2 shrink-0">
                      {currentSlide.cutouts.slice(0, 3).map((src, i) => (
                        <div
                          key={`${src}-${i}`}
                          className="w-8 h-8 rounded-full bg-white/95 border border-white/80 p-1 shadow-md flex items-center justify-center overflow-hidden"
                        >
                          <img loading="lazy" decoding="async" src={src} alt="" className="w-full h-full object-contain" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex gap-1.5">
                  {visualSlides.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSlideIdx(idx)}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        idx === slideIdx ? 'w-5 bg-[#4ADE80]' : 'w-1.5 bg-white/45'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Dynamic Stage-Aware Partner / Kitchen Card + Runner Appreciation Tip Card (Blinkit Reference!) */}
          <div
            className={`rounded-[22px] border p-4 space-y-3.5 ${
              isDark ? 'bg-[#161B24] border-white/[0.08]' : 'bg-white border-slate-200/80 shadow-xs'
            }`}
          >
            {/* Row 1: Stage-Matched Kitchen vs Assigned Delivery Partner Profile */}
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 border ${
                    liveStageIdx <= 1
                      ? 'bg-amber-50 border-amber-200 text-amber-700'
                      : 'bg-emerald-50 border-emerald-200 text-[#0C831F]'
                  }`}
                >
                  {liveStageIdx <= 1 ? (
                    cafeItems.length > 0 ? (
                      <ChefHat className="w-5 h-5" />
                    ) : (
                      <Package className="w-5 h-5" />
                    )
                  ) : (
                    <UserCheck className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[14px] font-black leading-tight truncate">
                    {liveStageIdx <= 1
                      ? cafeItems.length > 0
                        ? 'Preparing your order'
                        : 'Packing at ANVT Hub'
                      : liveStageIdx === 4
                      ? 'Delivered by Rohit'
                      : "I'm Rohit, your delivery partner"}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-400 truncate mt-0.5">
                    {liveStageIdx <= 1
                      ? `Coach ${order.coach}, Seat ${order.seat_number} • ${order.station_code} Halt`
                      : `Verified Platform Partner • ANVT`}
                  </p>
                </div>
              </div>
              <a
                href="tel:+918882779769"
                className="w-9 h-9 rounded-full bg-emerald-50 text-[#0C831F] border border-emerald-200 flex items-center justify-center shrink-0"
                title="Call Runner Desk"
              >
                <Phone className="w-4 h-4" />
              </a>
            </div>

            {/* Soft Stage Message Strip */}
            <div
              className={`rounded-xl px-3 py-2 text-[11.5px] font-bold leading-snug ${
                isDark
                  ? 'bg-emerald-500/12 text-emerald-300'
                  : 'bg-[#E9F9EE] text-[#0C831F]'
              }`}
            >
              {liveStageIdx <= 1
                ? `We're preparing & tamper-sealing your items ahead of your ${order.station_code} arrival`
                : liveStageIdx === 4
                ? `Order delivered straight to Coach ${order.coach}, Seat ${order.seat_number}`
                : `I have picked up your sealed parcel and I am heading to Coach ${order.coach}, Seat ${order.seat_number}`}
            </div>

            {/* Optional Tip Strip for Delivery Runner (₹10, ₹20 Most Tipped, ₹30, Other) */}
            <div
              className={`pt-3 border-t ${
                isDark ? 'border-white/[0.08]' : 'border-slate-100'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-2.5">
                <div>
                  <p className="text-[12.5px] font-black leading-tight">
                    Delivering straight to your seat!
                  </p>
                  <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
                    Thank them by leaving a small tip
                  </p>
                </div>
                {tipAmount > 0 && (
                  <span className="shrink-0 text-[10.5px] font-black bg-[#0C831F] text-white px-2.5 py-0.5 rounded-full">
                    ₹{tipAmount} Tip Added
                  </span>
                )}
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {[10, 20, 30].map((amt) => {
                  const active = tipAmount === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => handleSelectTip(amt)}
                      className={`relative py-2 rounded-xl border text-center cursor-pointer transition-all active:scale-95 ${
                        active
                          ? 'bg-emerald-50 border-[#0C831F] text-[#0C831F] ring-1 ring-[#0C831F]/30 shadow-xs'
                          : isDark
                          ? 'bg-[#0F131A] border-white/10 text-slate-200'
                          : 'bg-white border-slate-200 text-slate-800 shadow-2xs'
                      }`}
                    >
                      <span className="block text-[12px] font-black">₹{amt}</span>
                      {amt === 20 && (
                        <span className="block text-[7.5px] font-black uppercase tracking-wider text-[#0C831F] mt-0.5">
                          Most Tipped
                        </span>
                      )}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setCustomTipOpen((v) => !v)}
                  className={`py-2 rounded-xl border text-center cursor-pointer transition-all active:scale-95 ${
                    customTipOpen || (tipAmount > 0 && ![10, 20, 30].includes(tipAmount))
                      ? 'bg-emerald-50 border-[#0C831F] text-[#0C831F]'
                      : isDark
                      ? 'bg-[#0F131A] border-white/10 text-slate-200'
                      : 'bg-white border-slate-200 text-slate-800 shadow-2xs'
                  }`}
                >
                  <span className="block text-[11.5px] font-black">
                    {tipAmount > 0 && ![10, 20, 30].includes(tipAmount)
                      ? `₹${tipAmount}`
                      : 'Other'}
                  </span>
                </button>
              </div>

              {customTipOpen && (
                <div className="mt-2 flex items-center gap-2">
                  <input
                    value={customTipText}
                    onChange={(e) => setCustomTipText(e.target.value.replace(/\D/g, '').slice(0, 3))}
                    inputMode="numeric"
                    placeholder="Enter ₹ tip (e.g. 50)"
                    className={`flex-1 h-9 rounded-xl border px-3 text-xs font-bold focus:outline-none focus:border-[#0C831F] ${
                      isDark
                        ? 'bg-[#0C0F14] border-white/15 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = Number(customTipText || 0);
                      if (val > 0) handleSelectTip(val);
                      setCustomTipOpen(false);
                    }}
                    className="h-9 px-3.5 rounded-xl bg-[#0C831F] text-white text-xs font-black cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Order Items Grouped Cleanly with Crisp Contrast in Both Dark & Light Themes */}
          <div
            className={`rounded-[24px] border p-4 space-y-3.5 ${
              isDark ? 'bg-[#141923] border-white/[0.1] shadow-lg' : 'bg-white border-slate-200/80 shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p
                  className={`text-[12px] font-black uppercase tracking-wider ${
                    isDark ? 'text-slate-200' : 'text-slate-600'
                  }`}
                >
                  Items in this delivery
                </p>
                <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
                  {order.items.reduce((s, it) => s + it.quantity, 0)} items •{' '}
                  {order.station_code} Halt ({anvtArrival})
                </p>
              </div>
              <span className="text-xs font-black text-[#4ADE80] bg-[#0C831F]/25 border border-[#22C55E]/35 px-2.5 py-1 rounded-full">
                {order.order_code}
              </span>
            </div>

            {essentialItems.length > 0 && (
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/15 text-[#22C55E] border border-emerald-500/25">
                  <ShoppingBag className="w-3 h-3" />
                  <span>RailQuick Essentials</span>
                </div>
                <div className="space-y-2">
                  {essentialItems.map((it) => (
                    <div
                      key={it.id}
                      className={`flex items-center gap-3 p-2.5 rounded-2xl border ${
                        isDark
                          ? 'bg-[#1C2230] border-white/[0.1] shadow-2xs'
                          : 'bg-[#F8FAFC] border-slate-200/80'
                      }`}
                    >
                      <div className="w-11 h-11 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center p-1 shrink-0 shadow-2xs">
                        <img loading="lazy" decoding="async"
                          src={it.image_url}
                          alt={it.name}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p
                          className={`text-[12.5px] font-extrabold truncate ${
                            isDark ? 'text-white' : 'text-slate-900'
                          }`}
                        >
                          {it.name}
                        </p>
                        <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
                          Qty {it.quantity} • {it.unit}
                        </p>
                        {((it.preferences && it.preferences.length > 0) || it.note) && (
                          <p className="text-[10px] font-bold text-[#0C831F] mt-0.5 truncate">
                            {[...(it.preferences || []), it.note].filter(Boolean).join(' • ')}
                          </p>
                        )}
                      </div>
                      <span
                        className={`text-[13px] font-black shrink-0 px-2.5 py-1 rounded-lg ${
                          isDark ? 'bg-[#11151E] text-emerald-300' : 'bg-white text-slate-900 border border-slate-200/70'
                        }`}
                      >
                        ₹{it.price * it.quantity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {cafeItems.length > 0 && (
              <div
                className={`space-y-2 ${
                  essentialItems.length > 0 ? 'pt-3 border-t border-white/10' : ''
                }`}
              >
                <div className="inline-flex items-center gap-1.5 text-[10.5px] font-black px-2.5 py-1 rounded-full bg-[#0C831F]/12 text-[#0C831F] border border-[#0C831F]/25">
                  <Coffee className="w-3.5 h-3.5" />
                  <span>RailQuick Cafe</span>
                </div>
                <div className="space-y-2">
                  {cafeItems.map((it) => (
                    <div
                      key={it.id}
                      className={`flex items-center gap-3 p-2.5 rounded-2xl border ${
                        isDark
                          ? 'bg-[#1C2230] border-amber-500/20 shadow-2xs'
                          : 'bg-amber-50/55 border-amber-200/70'
                      }`}
                    >
                      <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-white/30 shadow-2xs">
                        <img loading="lazy" decoding="async"
                          src={it.image_url}
                          alt={it.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p
                          className={`text-[12.5px] font-extrabold truncate ${
                            isDark ? 'text-white' : 'text-slate-900'
                          }`}
                        >
                          {it.name}
                        </p>
                        <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
                          Qty {it.quantity} • {it.unit}
                        </p>
                        {((it.preferences && it.preferences.length > 0) || it.note) && (
                          <p className="text-[10px] font-bold text-[#0C831F] mt-0.5 truncate">
                            {[...(it.preferences || []), it.note].filter(Boolean).join(' • ')}
                          </p>
                        )}
                      </div>
                      <span
                        className={`text-[13px] font-black shrink-0 px-2.5 py-1 rounded-lg ${
                          isDark ? 'bg-[#11151E] text-amber-300' : 'bg-white text-slate-900 border border-amber-200/70'
                        }`}
                      >
                        ₹{it.price * it.quantity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div
              className={`rounded-2xl p-3.5 flex items-center justify-between border ${
                isDark
                  ? 'bg-gradient-to-r from-emerald-950/80 to-emerald-900/40 border-emerald-500/30'
                  : 'bg-[#F0FDF4] border-emerald-200/90'
              }`}
            >
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Total Payment
                </p>
                <p className={`text-xs font-extrabold mt-0.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {order.payment_method}
                </p>
              </div>
              <span className="text-[19px] font-black text-[#22C55E]">₹{order.grand_total}</span>
            </div>
          </div>

          {/* Need Help / Direct Contact Desk Card inside Live Order Tracker */}
          <div
            className={`rounded-[22px] border p-4 space-y-3 ${
              isDark ? 'bg-[#161B24] border-white/[0.08]' : 'bg-white border-slate-200/80 shadow-xs'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-[#0C831F] flex items-center justify-center shrink-0">
                <Headphones className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[13px] font-black leading-tight">Need help with this order?</p>
                <p className="text-[11px] text-slate-400">
                  Instant support for train delay, coach change or items
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {onOpenContact && (
                <button
                  type="button"
                  onClick={onOpenContact}
                  className="py-2.5 px-3 rounded-xl bg-[#0C831F]/10 hover:bg-[#0C831F]/15 border border-[#0C831F]/25 text-[#0C831F] text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <span>Contact Support</span>
                </button>
              )}
              <a
                href={`https://wa.me/918882779769?text=${encodeURIComponent(
                  `Hi RailQuick Support, need help with order ${order.order_code} on #${order.train_number} (Coach ${order.coach}, Seat ${order.seat_number})`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`py-2.5 px-3 rounded-xl border text-xs font-black flex items-center justify-center gap-1.5 ${
                  onOpenContact ? '' : 'col-span-2'
                } ${
                  isDark
                    ? 'bg-[#0F131A] border-white/10 text-emerald-300'
                    : 'bg-emerald-50 border-emerald-200 text-[#0C831F]'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp Help</span>
              </a>
            </div>

            {/* Cancel Order Option in Need Help (10-Minute Window after Order Creation for Instant Refund) */}
            {!isDelivered && !isCancelled && (
              cancelSecondsLeft > 0 ? (
                confirmCancelOpen ? (
                  <div
                    className={`rounded-2xl border p-3.5 space-y-2.5 ${
                      isDark ? 'bg-rose-950/35 border-rose-500/35' : 'bg-rose-50 border-rose-200'
                    }`}
                  >
                    <p className="text-xs font-extrabold text-rose-500 leading-snug">
                      Cancel {order.order_code}? Full refund of ₹{order.grand_total} will be processed to {order.payment_method}.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={cancellingOrder}
                        onClick={handleCancelOrder}
                        className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {cancellingOrder ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
                        <span>Confirm Cancel &amp; Refund</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmCancelOpen(false)}
                        className={`px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                          isDark ? 'bg-white/10 text-slate-200' : 'bg-white border border-slate-200 text-slate-700'
                        }`}
                      >
                        Keep Order
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmCancelOpen(true)}
                    className={`w-full py-2.5 px-3.5 rounded-xl border text-xs font-black flex items-center justify-between cursor-pointer ${
                      isDark
                        ? 'bg-rose-500/12 border-rose-500/30 text-rose-300 hover:bg-rose-500/18'
                        : 'bg-rose-50/80 border-rose-200 text-rose-700 hover:bg-rose-100/70'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Cancel Order &amp; Refund</span>
                    </span>
                    <span className="text-[10.5px] font-black bg-rose-500/15 px-2 py-0.5 rounded-full tabular-nums">
                      {formattedCancelLeft} left
                    </span>
                  </button>
                )
              ) : (
                <div
                  className={`rounded-xl px-3 py-2 text-[10.5px] font-semibold border ${
                    isDark
                      ? 'bg-white/[0.04] border-white/[0.08] text-slate-400'
                      : 'bg-slate-50 border-slate-200/80 text-slate-500'
                  }`}
                >
                  Self-cancellation window (10 mins after ordering) has closed — use Contact Support above for urgent changes.
                </div>
              )
            )}

            {isCancelled && (
              <div className="rounded-xl px-3 py-2.5 bg-emerald-500/12 border border-emerald-500/25 text-[#0C831F] text-xs font-extrabold flex items-center gap-2">
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Refund of ₹{order.grand_total} initiated to {order.payment_method}</span>
              </div>
            )}

            {!isDelivered && !isCancelled && onOrderUpdated && (
              <button
                type="button"
                disabled={markingDelivered}
                onClick={handleMarkDelivered}
                className={`w-full py-2.5 px-3 rounded-xl border text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                  isDark
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
                    : 'bg-[#F0FDF4] border-emerald-300 text-[#0C831F] hover:bg-emerald-100/70'
                }`}
              >
                {markingDelivered ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span>Confirm Order Received ✓</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Tactile Bistro CTA */}
      <div
        className={`sticky bottom-0 px-4 py-3.5 border-t ${
          isDark ? 'bg-[#0C0F14]/95 border-white/10' : 'bg-white/95 border-slate-200'
        } backdrop-blur shadow-[0_-8px_24px_rgba(0,0,0,0.08)]`}
      >
        <motion.button
          whileTap={{ scale: 0.98, y: 2 }}
          onClick={onPrimaryCta || onClose}
          className="w-full h-[52px] rounded-[16px] bg-[#0C831F] hover:bg-[#0A6F1A] border-[1.5px] border-[#075813] border-b-[4.5px] border-b-[#04360B] active:border-b-[2px] text-white font-black text-[15px] tracking-tight flex items-center justify-center cursor-pointer shadow-[0_10px_24px_rgba(12,131,31,0.28)] transition-all"
        >
          <span>{primaryCtaLabel}</span>
        </motion.button>
      </div>
    </div>
  );
};
