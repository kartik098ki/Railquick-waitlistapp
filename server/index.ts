import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import {
  configure,
  checkPNRStatus,
  getTrainInfo,
  trackTrain,
  trackTrainV2,
  trainsByName,
  trainByNumber,
  liveAtStation,
} from 'railkit';
import { FALLBACK_CATEGORIES, FALLBACK_PRODUCTS } from './catalogFallback.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

const PORT = Number(process.env.PORT || 5173);
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://iywgzqgxgqjruaiojhnd.supabase.co';
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY || '';
const ENV_RAILKIT_KEY = process.env.RAILKIT_API_KEY || '';

const supabaseAdmin = SUPABASE_SECRET_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : null;

// Live RailKit key cache (refreshes from Supabase app_config automatically every 5s)
let cachedRailkitKey = ENV_RAILKIT_KEY;
let lastKeyCheck = 0;

function isValidRailkitKey(val?: string | null): boolean {
  const s = String(val || '').trim();
  return /^irctc_[a-zA-Z0-9]{16,}$/.test(s);
}

async function ensureRailkitKey(force = false): Promise<string> {
  const now = Date.now();
  if (!force && now - lastKeyCheck < 15000 && isValidRailkitKey(cachedRailkitKey)) {
    configure(cachedRailkitKey);
    return cachedRailkitKey;
  }
  lastKeyCheck = now;
  if (supabaseAdmin) {
    try {
      const { data, error } = await supabaseAdmin
        .from('app_config')
        .select('value')
        .eq('key', 'railkit_api_key')
        .maybeSingle();
      if (!error && isValidRailkitKey(data?.value)) {
        cachedRailkitKey = String(data?.value).trim();
      }
    } catch {
      // Table may not exist yet before schema.sql is applied
    }
  }
  if (!isValidRailkitKey(cachedRailkitKey)) {
    cachedRailkitKey = ENV_RAILKIT_KEY;
  }
  configure(cachedRailkitKey);
  return cachedRailkitKey;
}

// Initial configure
if (ENV_RAILKIT_KEY) {
  configure(ENV_RAILKIT_KEY);
}

function toDDMMYYYY(dateInput?: string): string {
  if (!dateInput) {
    const now = new Date();
    const ist = new Date(now.getTime() + 5.5 * 3600 * 1000);
    const dd = String(ist.getUTCDate()).padStart(2, '0');
    const mm = String(ist.getUTCMonth() + 1).padStart(2, '0');
    const yyyy = ist.getUTCFullYear();
    return `${dd}-${mm}-${yyyy}`;
  }
  // If already DD-MM-YYYY
  if (/^\d{2}-\d{2}-\d{4}$/.test(dateInput.trim())) return dateInput.trim();
  // Try parsing "22 Aug 2026..." or ISO
  const parsed = new Date(dateInput);
  if (!Number.isNaN(parsed.getTime())) {
    const dd = String(parsed.getDate()).padStart(2, '0');
    const mm = String(parsed.getMonth() + 1).padStart(2, '0');
    const yyyy = parsed.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  }
  return toDDMMYYYY();
}

function offsetDDMMYYYY(baseDDMMYYYY: string, deltaDays: number): string {
  const [dd, mm, yyyy] = baseDDMMYYYY.split('-').map(Number);
  const dt = new Date(Date.UTC(yyyy, mm - 1, dd));
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return `${String(dt.getUTCDate()).padStart(2, '0')}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${dt.getUTCFullYear()}`;
}

const liveTrainServerCache = new Map<string, { ts: number; payload: any }>();
const LIVE_SERVER_CACHE_MS = 45 * 1000;

async function trackTrainSmart(trainNo: string, requestedDate: string, allowAutoPrevDays = true) {
  if (!allowAutoPrevDays) {
    try {
      const v1 = await trackTrain(trainNo, requestedDate);
      if (v1?.success && v1?.data) return { data: v1.data, usedDate: requestedDate };
    } catch {}
    try {
      const v2 = await trackTrainV2(trainNo, requestedDate);
      if (v2?.success && v2?.data) return { data: v2.data, usedDate: requestedDate };
    } catch {}
    return { data: null, usedDate: requestedDate };
  }

  const prevDate = offsetDDMMYYYY(requestedDate, -1);
  const [todayRes, yestRes] = await Promise.allSettled([
    trackTrain(trainNo, requestedDate),
    trackTrain(trainNo, prevDate),
  ]);
  const todayData = todayRes.status === 'fulfilled' && todayRes.value?.success ? todayRes.value.data : null;
  const yestData = yestRes.status === 'fulfilled' && yestRes.value?.success ? yestRes.value.data : null;

  const isRunning = (d: any) =>
    Boolean(d && (d.progress?.journeyStatus === 'running' || d.currentStationCode));
  const todayStarted = isRunning(todayData) && todayData?.progress?.journeyStatus !== 'not_started';
  const yestRunning = yestData?.progress?.journeyStatus === 'running';

  if (yestData && (yestRunning || (!todayStarted && isRunning(yestData)))) {
    return { data: yestData, usedDate: prevDate };
  }
  if (todayData) {
    if (
      (!Array.isArray(todayData.coachPosition) || todayData.coachPosition.length === 0) &&
      Array.isArray(yestData?.coachPosition) &&
      yestData.coachPosition.length > 0
    ) {
      todayData.coachPosition = yestData.coachPosition;
    }
    return { data: todayData, usedDate: requestedDate };
  }
  if (yestData) {
    return { data: yestData, usedDate: prevDate };
  }

  try {
    const v2 = await trackTrainV2(trainNo, requestedDate);
    if (v2?.success && v2?.data) {
      return { data: v2.data, usedDate: requestedDate };
    }
  } catch {}

  return { data: null, usedDate: requestedDate };
}

function extractRouteStations(trainInfoData: any): Array<{
  stnCode: string;
  stnName: string;
  arrival: string;
  departure: string;
  halt: string;
  day: string;
  platform?: string | number;
}> {
  const route = trainInfoData?.route || trainInfoData?.stations || [];
  if (!Array.isArray(route)) return [];
  return route.map((s: any) => ({
    stnCode: String(s.stnCode || s.stationCode || s.code || '').toUpperCase(),
    stnName: String(s.stnName || s.stationName || s.name || ''),
    arrival: String(s.arrival || '--'),
    departure: String(s.departure || '--'),
    halt: String(s.halt || `${s.haltMinutes ?? 0} min`),
    day: String(s.day || '1'),
    platform: s.platform,
  }));
}

function evaluateAnvtServiceability(params: {
  routeStations: Array<{ stnCode: string; stnName: string; arrival: string; departure: string; halt: string }>;
  liveTimeline?: any[];
  boardingCode?: string;
  destinationCode?: string;
}) {
  const { routeStations, liveTimeline, boardingCode, destinationCode } = params;

  const isAnvt = (code?: string, name?: string) => {
    const c = (code || '').trim().toUpperCase();
    const n = (name || '').trim().toUpperCase();
    return c === 'ANVT' || n.includes('ANAND VIHAR TERMINAL') || n.includes('ANAND VIHAR TRM');
  };

  let anvtInRoute = false;
  let anvtStopDetails: { stnCode: string; stnName: string; arrival: string; departure: string; halt: string } | null = null;
  let anvtStatus: 'upcoming' | 'current' | 'passed' | 'scheduled' = 'scheduled';

  // Check live timeline stoppage points first if available (ignore non-stop intermediate passing points like ANVR)
  if (Array.isArray(liveTimeline) && liveTimeline.length > 0) {
    const liveIdx = liveTimeline.findIndex(
      (pt) => pt.type !== 'intermediate' && isAnvt(pt.stationCode || pt.stnCode, pt.stationName || pt.stnName)
    );
    if (liveIdx !== -1) {
      anvtInRoute = true;
      const pt = liveTimeline[liveIdx];
      const st = String(pt.status || '').toLowerCase();
      if (st === 'passed') anvtStatus = 'passed';
      else if (st === 'current') anvtStatus = 'current';
      else anvtStatus = 'upcoming';

      anvtStopDetails = {
        stnCode: 'ANVT',
        stnName: pt.stationName || 'ANAND VIHAR TERMINAL',
        arrival: pt.arrival?.actual || pt.arrival?.scheduled || '--',
        departure: pt.departure?.actual || pt.departure?.scheduled || '--',
        halt: pt.halt || 'Halt',
      };
    }
  }

  // Also check static schedule route
  const routeIdx = routeStations.findIndex((s) => isAnvt(s.stnCode, s.stnName));
  if (routeIdx !== -1) {
    anvtInRoute = true;
    if (!anvtStopDetails) {
      anvtStopDetails = routeStations[routeIdx];
    }
    // Check passenger leg on PNR if boarding & destination are provided
    if (boardingCode && destinationCode) {
      const bIdx = routeStations.findIndex((s) => s.stnCode === boardingCode.toUpperCase());
      const dIdx = routeStations.findIndex((s) => s.stnCode === destinationCode.toUpperCase());
      if (bIdx !== -1 && dIdx !== -1) {
        if (routeIdx < bIdx || routeIdx > dIdx) {
          return {
            isAnvtOnRoute: true,
            isArrivingAtAnvt: false,
            reason: `Your journey segment (${boardingCode} → ${destinationCode}) does not pass through Anand Vihar Terminal (ANVT).`,
            anvtStopDetails,
            anvtStatus,
          };
        }
      }
    }
  }

  if (!anvtInRoute) {
    return {
      isAnvtOnRoute: false,
      isArrivingAtAnvt: false,
      reason: 'This train does not halt at Anand Vihar Terminal (ANVT).',
      anvtStopDetails: null,
      anvtStatus: 'scheduled' as const,
    };
  }

  if (anvtStatus === 'passed') {
    return {
      isAnvtOnRoute: true,
      isArrivingAtAnvt: false,
      reason: 'Train has already departed from Anand Vihar Terminal (ANVT).',
      anvtStopDetails,
      anvtStatus,
    };
  }

  return {
    isAnvtOnRoute: true,
    isArrivingAtAnvt: true,
    reason: anvtStatus === 'current' ? 'Train is currently at Anand Vihar Terminal (ANVT).' : 'Train is scheduled to arrive at Anand Vihar Terminal (ANVT).',
    anvtStopDetails,
    anvtStatus,
  };
}

// ---------------------------------------------------------------------------
// Health & Live Config
// ---------------------------------------------------------------------------
app.get('/api/health', async (_req, res) => {
  const key = await ensureRailkitKey();
  res.json({
    ok: true,
    supabaseConnected: Boolean(supabaseAdmin),
    railkitConfigured: Boolean(key),
    railkitKeyPrefix: key ? `${key.slice(0, 10)}...` : null,
  });
});

app.get('/api/store-status', async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  const fallbackStore = {
    station_code: 'ANVT',
    station_name: 'Anand Vihar Terminal',
    is_open: true,
    closed_message: 'The store was closed',
    open_hours: '06:00 AM - 11:30 PM',
    min_free_delivery: 199,
    delivery_fee: 19,
  };
  const fallbackPublicConfig = {
    instagram_url: 'https://www.instagram.com/railquick/',
    support_email: 'support@railquick.in',
    support_phone: '+91 8882779769',
  };

  if (!supabaseAdmin) {
    return res.json({ store: fallbackStore, config: fallbackPublicConfig, source: 'fallback' });
  }

  try {
    const [storeRes, cfgRes] = await Promise.all([
      supabaseAdmin.from('store_settings').select('*').eq('station_code', 'ANVT').maybeSingle(),
      supabaseAdmin.from('app_config').select('key,value').in('key', ['instagram_url', 'support_email', 'support_phone']),
    ]);

    const configMap = { ...fallbackPublicConfig };
    if (Array.isArray(cfgRes.data)) {
      for (const row of cfgRes.data) {
        if (row.key in configMap && row.value) {
          (configMap as any)[row.key] = row.value;
        }
      }
    }

    return res.json({
      store: storeRes.data || fallbackStore,
      config: configMap,
      source: storeRes.data ? 'supabase' : 'fallback',
    });
  } catch {
    return res.json({ store: fallbackStore, config: fallbackPublicConfig, source: 'fallback' });
  }
});

app.get('/api/catalog', async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  if (!supabaseAdmin) {
    return res.json({ categories: FALLBACK_CATEGORIES, products: FALLBACK_PRODUCTS, source: 'fallback' });
  }
  try {
    const [catRes, prodRes] = await Promise.all([
      supabaseAdmin.from('categories').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
      supabaseAdmin.from('products').select('*').eq('in_stock', true).order('sort_order', { ascending: true }),
    ]);

    const categories = !catRes.error && catRes.data?.length ? catRes.data : FALLBACK_CATEGORIES;
    const products = !prodRes.error && prodRes.data?.length ? prodRes.data : FALLBACK_PRODUCTS;

    return res.json({
      categories,
      products,
      source: prodRes.data?.length ? 'supabase' : 'fallback',
    });
  } catch {
    return res.json({ categories: FALLBACK_CATEGORIES, products: FALLBACK_PRODUCTS, source: 'fallback' });
  }
});

// ---------------------------------------------------------------------------
// PNR Verification + Route Serviceability (ANVT)
// ---------------------------------------------------------------------------
app.get('/api/pnr/:pnr', async (req, res) => {
  const pnr = String(req.params.pnr || '').replace(/\D/g, '');
  if (pnr.length !== 10) {
    return res.status(400).json({ success: false, error: 'Please enter a valid 10-digit PNR number.' });
  }

  try {
    await ensureRailkitKey();
    const pnrRes = await checkPNRStatus(pnr);

    if (!pnrRes || !pnrRes.success || !pnrRes.data) {
      return res.status(404).json({
        success: false,
        error: pnrRes?.error || 'Could not find valid PNR details. Please verify your 10-digit PNR.',
      });
    }

    const pnrData = pnrRes.data;
    const trainNumber = String(pnrData?.train?.number || '').trim();
    const trainName = String(pnrData?.train?.name || 'Express Train').trim();
    const dateOfJourney = pnrData?.journey?.dateOfJourney || '';
    const formattedDate = toDDMMYYYY(dateOfJourney);

    const firstPassenger = Array.isArray(pnrData.passengers) ? pnrData.passengers[0] : null;
    const coach =
      firstPassenger?.current?.coach ||
      firstPassenger?.booking?.coach ||
      pnrData?.journey?.class ||
      'Coach';
    const berthNo = firstPassenger?.current?.berthNo || firstPassenger?.booking?.berthNo || '';
    const berthCode = firstPassenger?.current?.berthCode || firstPassenger?.booking?.berthCode || '';
    const seatDisplay = berthNo ? `${berthNo}${berthCode ? ` (${berthCode})` : ''}` : 'Confirmed';

    let routeStations: ReturnType<typeof extractRouteStations> = [];
    let liveTimeline: any[] = [];
    let liveData: any = null;

    if (trainNumber) {
      const [infoRes, liveRes] = await Promise.allSettled([
        getTrainInfo(trainNumber),
        trackTrainSmart(trainNumber, formattedDate, true),
      ]);

      if (infoRes.status === 'fulfilled' && infoRes.value?.success && infoRes.value?.data) {
        routeStations = extractRouteStations(infoRes.value.data);
      }
      if (liveRes.status === 'fulfilled' && liveRes.value?.data) {
        liveData = liveRes.value.data;
        liveTimeline = Array.isArray(liveData.timeline) ? liveData.timeline : [];
      }
    }

    const serviceability = evaluateAnvtServiceability({
      routeStations,
      liveTimeline,
      boardingCode: pnrData?.journey?.boardingPoint?.code || pnrData?.journey?.source?.code,
      destinationCode: pnrData?.journey?.destination?.code,
    });

    // Save check into Supabase asynchronously
    const userId = req.header('x-user-id') || null;
    if (supabaseAdmin) {
      supabaseAdmin
        .from('pnr_checks')
        .insert({
          user_id: userId,
          lookup_type: 'pnr',
          pnr_number: pnr,
          train_number: trainNumber,
          train_name: trainName,
          journey_date: formattedDate,
          coach: String(coach),
          seat_number: String(seatDisplay),
          is_anvt_serviceable: serviceability.isArrivingAtAnvt,
          raw_summary: {
            source: pnrData?.journey?.source,
            destination: pnrData?.journey?.destination,
            boardingPoint: pnrData?.journey?.boardingPoint,
            chart: pnrData?.chart,
          },
        })
        .then(() => {}, () => {});
    }

    return res.json({
      success: true,
      data: {
        pnr,
        trainNumber,
        trainName,
        coach: String(coach),
        seatNumber: String(seatDisplay),
        travelClass: pnrData?.journey?.class || '',
        dateOfJourney,
        formattedDate,
        source: pnrData?.journey?.source || null,
        destination: pnrData?.journey?.destination || null,
        boardingPoint: pnrData?.journey?.boardingPoint || null,
        chartStatus: pnrData?.chart?.status || '',
        passengers: pnrData?.passengers || [],
        routeStations,
        liveStatus: liveData,
        serviceability,
      },
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'RailKit API error while verifying PNR.',
    });
  }
});

// ---------------------------------------------------------------------------
// Live Train Status (trackTrain + fallback to trackTrainV2 & getTrainInfo)
// ---------------------------------------------------------------------------
app.get('/api/train/:trainNo/live', async (req, res) => {
  const trainNo = String(req.params.trainNo || '').replace(/\D/g, '');
  const rawDate = String(req.query.date || '');
  const dateStr = toDDMMYYYY(rawDate);
  const autoFallback = req.query.exact !== '1';

  if (trainNo.length !== 5) {
    return res.status(400).json({ success: false, error: 'Please enter a valid 5-digit train number.' });
  }

  try {
    const cacheKey = `${trainNo}:${autoFallback ? 'auto' : dateStr}`;
    const cached = liveTrainServerCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < LIVE_SERVER_CACHE_MS) {
      return res.json(cached.payload);
    }

    await ensureRailkitKey();
    const [smartLive, infoRes] = await Promise.allSettled([
      trackTrainSmart(trainNo, dateStr, autoFallback),
      getTrainInfo(trainNo),
    ]);

    const liveData = smartLive.status === 'fulfilled' ? smartLive.value.data : null;
    const usedDate = smartLive.status === 'fulfilled' ? smartLive.value.usedDate : dateStr;

    const infoData = infoRes.status === 'fulfilled' && infoRes.value?.success ? infoRes.value.data : null;
    const routeStations = infoData ? extractRouteStations(infoData) : [];

    if (!liveData && (!infoData || !autoFallback)) {
      return res.status(404).json({
        success: false,
        error: !autoFallback
          ? `No active running train found for #${trainNo} on ${dateStr}. Select a running departure date.`
          : 'No live status or schedule found for this train number.',
      });
    }

    const timeline = Array.isArray(liveData?.timeline) ? liveData.timeline : [];
    const trainName =
      liveData?.trainName ||
      infoData?.trainInfo?.train_name ||
      `Train #${trainNo}`;

    const serviceability = evaluateAnvtServiceability({
      routeStations,
      liveTimeline: timeline,
    });

    const userId = req.header('x-user-id') || null;
    if (supabaseAdmin) {
      supabaseAdmin
        .from('pnr_checks')
        .insert({
          user_id: userId,
          lookup_type: 'live_status',
          train_number: trainNo,
          train_name: trainName,
          journey_date: usedDate,
          is_anvt_serviceable: serviceability.isArrivingAtAnvt,
          raw_summary: {
            statusNote: liveData?.statusNote || null,
            currentStationCode: liveData?.currentStationCode || null,
          },
        })
        .then(() => {}, () => {});
    }

    const payload = {
      success: true,
      data: {
        trainNumber: trainNo,
        trainName,
        date: usedDate,
        statusNote: liveData?.statusNote || 'Scheduled timetable loaded (Live run starts near departure)',
        lastUpdate: liveData?.lastUpdate || null,
        currentStationCode: liveData?.currentStationCode || null,
        progress: liveData?.progress || null,
        timeline,
        routeStations,
        coachPosition: Array.isArray(liveData?.coachPosition) ? liveData.coachPosition : null,
        trainInfo: infoData?.trainInfo || null,
        serviceability,
      },
    };
    liveTrainServerCache.set(cacheKey, { ts: Date.now(), payload });
    return res.json(payload);
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Error fetching live train status.',
    });
  }
});

// ---------------------------------------------------------------------------
// Find Train Search & Live Station Board (for horizontal quick options)
// ---------------------------------------------------------------------------
app.get('/api/train/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) {
    return res.json({ success: true, trains: [] });
  }
  try {
    await ensureRailkitKey();
    const result = /^\d+$/.test(q) ? await trainByNumber(q) : await trainsByName(q);
    const list = Array.isArray(result?.data) ? result.data : Array.isArray(result?.data?.trains) ? result.data.trains : [];
    return res.json({ success: true, trains: list });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Train search failed', trains: [] });
  }
});

app.get('/api/station/:code/live', async (req, res) => {
  const code = String(req.params.code || 'ANVT').toUpperCase();
  const hours = Number(req.query.hours || 4);
  const validHours = hours === 2 || hours === 8 ? hours : 4;
  try {
    await ensureRailkitKey();
    const result = await liveAtStation(code, validHours);
    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Live station error' });
  }
});

// ---------------------------------------------------------------------------
// Orders, Train Requests, Contact Form (Persisted to Supabase)
// ---------------------------------------------------------------------------
app.get('/api/orders', async (req, res) => {
  const userId = req.header('x-user-id');
  const email = req.header('x-user-email');
  if (!supabaseAdmin || (!userId && !email)) {
    return res.json({ success: true, orders: [] });
  }
  try {
    let query = supabaseAdmin.from('orders').select('*').order('created_at', { ascending: false }).limit(25);
    if (userId) query = query.eq('user_id', userId);
    else if (email) query = query.eq('user_email', email);
    const { data, error } = await query;
    if (error) return res.json({ success: false, orders: [], error: error.message });
    return res.json({ success: true, orders: data || [] });
  } catch {
    return res.json({ success: true, orders: [] });
  }
});

app.post('/api/orders', async (req, res) => {
  const payload = req.body || {};
  const trainNumber = String(payload.train_number || '').trim();
  const coach = String(payload.coach || '').trim();
  const seatNumber = String(payload.seat_number || '').trim();
  const items = Array.isArray(payload.items) ? payload.items : [];

  if (!trainNumber || items.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'Valid train run and at least one cart item are required to place an order.',
    });
  }
  if (!coach || coach.toLowerCase() === 'coach' || !seatNumber || seatNumber.toLowerCase() === 'select seat') {
    return res.status(400).json({
      success: false,
      error: 'Please enter a valid Coach and Seat number before placing your order.',
    });
  }

  const orderCode = `RQ-${Math.floor(100000 + Math.random() * 900000)}`;
  const orderRecord = {
    order_code: orderCode,
    user_id: payload.user_id || null,
    user_email: payload.user_email || null,
    user_name: payload.user_name || null,
    pnr_number: payload.pnr_number || null,
    journey_date: payload.journey_date ? String(payload.journey_date) : null,
    train_number: trainNumber,
    train_name: String(payload.train_name || ''),
    coach,
    seat_number: seatNumber,
    station_code: 'ANVT',
    station_name: 'Anand Vihar Terminal',
    items,
    item_total: Number(payload.item_total || 0),
    delivery_fee: Number(payload.delivery_fee || 0),
    grand_total: Number(payload.grand_total || 0),
    payment_method: String(payload.payment_method || 'UPI / Cash on Seat'),
    status: 'confirmed',
  };

  if (supabaseAdmin) {
    try {
      // Also enforce server-side store open check
      const { data: storeRow } = await supabaseAdmin
        .from('store_settings')
        .select('is_open, closed_message')
        .eq('station_code', 'ANVT')
        .maybeSingle();
      if (storeRow && storeRow.is_open === false) {
        return res.status(409).json({
          success: false,
          storeClosed: true,
          error: storeRow.closed_message || 'The store was closed',
        });
      }

      const { data, error } = await supabaseAdmin.from('orders').insert(orderRecord).select().single();
      if (!error && data) {
        return res.json({ success: true, order: data });
      }
    } catch {}
  }

  return res.json({
    success: true,
    order: { ...orderRecord, id: orderCode, created_at: new Date().toISOString() },
  });
});

app.patch('/api/orders/:id/status', async (req, res) => {
  const idOrCode = String(req.params.id || '').trim();
  const nextStatus = String(req.body?.status || '').trim().toLowerCase();
  const allowed = new Set(['confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled']);
  if (!idOrCode || !allowed.has(nextStatus)) {
    return res.status(400).json({ success: false, error: 'Valid order id and status are required.' });
  }

  if (supabaseAdmin) {
    try {
      const col = idOrCode.startsWith('RQ-') ? 'order_code' : 'id';
      const { data, error } = await supabaseAdmin
        .from('orders')
        .update({ status: nextStatus })
        .eq(col, idOrCode)
        .select()
        .maybeSingle();
      if (!error && data) {
        return res.json({ success: true, order: data });
      }
    } catch {}
  }

  return res.json({
    success: true,
    order: { id: idOrCode, order_code: idOrCode, status: nextStatus },
  });
});

app.post('/api/suggest-product', async (req, res) => {
  const payload = req.body || {};
  const queryText = String(payload.suggestion_text || '').trim();
  if (!queryText) {
    return res.status(400).json({ success: false, error: 'Please type a product suggestion.' });
  }
  if (supabaseAdmin) {
    try {
      await supabaseAdmin.from('product_suggestions').insert({
        user_id: payload.user_id || null,
        user_email: payload.user_email || null,
        mode: payload.mode === 'cafe' ? 'cafe' : 'essentials',
        suggestion_text: queryText,
        train_number: payload.train_number ? String(payload.train_number) : null,
      });
    } catch {}
  }
  return res.json({ success: true });
});

app.post('/api/train-request', async (req, res) => {
  const payload = req.body || {};
  if (supabaseAdmin) {
    try {
      await supabaseAdmin.from('train_requests').insert({
        user_id: payload.user_id || null,
        user_email: payload.user_email || null,
        train_number: payload.train_number || null,
        train_name: payload.train_name || null,
        station_code: payload.station_code || null,
        station_name: payload.station_name || null,
        pnr_number: payload.pnr_number || null,
      });
    } catch {}
  }
  return res.json({ success: true });
});

app.post('/api/contact', async (req, res) => {
  const payload = req.body || {};
  if (!payload.full_name || !payload.email || !payload.message) {
    return res.status(400).json({ success: false, error: 'Name, email, and message are required.' });
  }
  if (supabaseAdmin) {
    try {
      const { error } = await supabaseAdmin.from('contact_messages').insert({
        user_id: payload.user_id || null,
        full_name: String(payload.full_name),
        email: String(payload.email),
        phone: payload.phone ? String(payload.phone) : null,
        topic: String(payload.topic || 'General Inquiry'),
        pnr_number: payload.pnr_number ? String(payload.pnr_number) : null,
        message: String(payload.message),
      });
      if (error) {
        return res.status(500).json({ success: false, error: error.message });
      }
    } catch (e: any) {
      return res.status(500).json({ success: false, error: e?.message || 'Failed to save message' });
    }
  }
  return res.json({ success: true });
});

// Serve frontend: Vite dev middleware in dev, static dist in production
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, '..', 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, () => {
    console.log(`RailQuick app & API running on http://localhost:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}

export default app;
