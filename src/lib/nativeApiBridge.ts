import {
  configure as configureRailkit,
  checkPNRStatus,
  getTrainInfo,
  trackTrain,
  trackTrainV2,
  trainsByName,
  trainByNumber,
  liveAtStation,
} from 'railkit';
import { supabase, nativeHttpFetch } from './supabase';

let lastApkKeyFetch = 0;
const ENV_FALLBACK_KEY = String(import.meta.env.VITE_RAILKIT_API_KEY || '').trim();
let cachedApkRailkitKey = ENV_FALLBACK_KEY;

function isValidApkRailkitKey(val?: string | null): boolean {
  const s = String(val || '').trim();
  return /^irctc_[a-zA-Z0-9]{16,}$/.test(s);
}

async function ensureApkRailkitKey(): Promise<string> {
  const now = Date.now();
  if (now - lastApkKeyFetch > 15000 || !isValidApkRailkitKey(cachedApkRailkitKey)) {
    lastApkKeyFetch = now;
    try {
      const { data, error } = await supabase.rpc('get_railkit_key');
      if (!error && typeof data === 'string' && isValidApkRailkitKey(data)) {
        cachedApkRailkitKey = data.trim();
      }
    } catch {
      // Optional RPC not installed yet — fallback to env key
    }
  }
  if (!isValidApkRailkitKey(cachedApkRailkitKey)) {
    cachedApkRailkitKey = ENV_FALLBACK_KEY;
  }
  if (cachedApkRailkitKey) {
    configureRailkit(cachedApkRailkitKey);
  }
  return cachedApkRailkitKey;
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
  if (/^\d{2}-\d{2}-\d{4}$/.test(dateInput.trim())) return dateInput.trim();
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

const liveTrainCache = new Map<string, { ts: number; payload: any }>();
const searchTrainCache = new Map<string, { ts: number; trains: any[] }>();
const LIVE_CACHE_TTL_MS = 45 * 1000;
const SEARCH_CACHE_TTL_MS = 180 * 1000;

function pickBestLiveRun(
  todayData: any,
  todayDate: string,
  yestData: any,
  yestDate: string
): { data: any; usedDate: string } | null {
  const isRunning = (d: any) =>
    Boolean(d && (d.progress?.journeyStatus === 'running' || d.currentStationCode));
  const todayStarted = isRunning(todayData) && todayData?.progress?.journeyStatus !== 'not_started';
  const yestRunning = yestData?.progress?.journeyStatus === 'running';

  // Prefer actively running yesterday train if today's train hasn't started yet
  if (yestData && (yestRunning || (!todayStarted && isRunning(yestData)))) {
    return { data: yestData, usedDate: yestDate };
  }
  if (todayData) {
    // Borrow physical rake coachPosition from yesterday's run if today's upcoming run hasn't populated coaches yet
    if (
      (!Array.isArray(todayData.coachPosition) || todayData.coachPosition.length === 0) &&
      Array.isArray(yestData?.coachPosition) &&
      yestData.coachPosition.length > 0
    ) {
      todayData.coachPosition = yestData.coachPosition;
    }
    return { data: todayData, usedDate: todayDate };
  }
  if (yestData) {
    return { data: yestData, usedDate: yestDate };
  }
  return null;
}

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
  // Run today + yesterday V1 lookups in parallel so Auto mode finishes in ~400ms total
  const [todayRes, yestRes] = await Promise.allSettled([
    trackTrain(trainNo, requestedDate),
    trackTrain(trainNo, prevDate),
  ]);

  const todayData = todayRes.status === 'fulfilled' && todayRes.value?.success ? todayRes.value.data : null;
  const yestData = yestRes.status === 'fulfilled' && yestRes.value?.success ? yestRes.value.data : null;
  const picked = pickBestLiveRun(todayData, requestedDate, yestData, prevDate);
  if (picked) return picked;

  try {
    const v2 = await trackTrainV2(trainNo, requestedDate);
    if (v2?.success && v2?.data) return { data: v2.data, usedDate: requestedDate };
  } catch {}
  return { data: null, usedDate: requestedDate };
}

function extractRouteStations(trainInfoData: any) {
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

  if (Array.isArray(liveTimeline) && liveTimeline.length > 0) {
    const liveIdx = liveTimeline.findIndex(
      (pt) => pt.type !== 'intermediate' && isAnvt(pt.stationCode || pt.stnCode, pt.stationName || pt.stnName)
    );
    if (liveIdx !== -1) {
      anvtInRoute = true;
      const pt = liveTimeline[liveIdx];
      const st = String(pt.status || '').toLowerCase();
      anvtStatus = st === 'passed' ? 'passed' : st === 'current' ? 'current' : 'upcoming';
      anvtStopDetails = {
        stnCode: 'ANVT',
        stnName: pt.stationName || 'ANAND VIHAR TERMINAL',
        arrival: pt.arrival?.actual || pt.arrival?.scheduled || '--',
        departure: pt.departure?.actual || pt.departure?.scheduled || '--',
        halt: pt.halt || 'Halt',
      };
    }
  }

  const routeIdx = routeStations.findIndex((s) => isAnvt(s.stnCode, s.stnName));
  if (routeIdx !== -1) {
    anvtInRoute = true;
    if (!anvtStopDetails) anvtStopDetails = routeStations[routeIdx];
    if (boardingCode && destinationCode) {
      const bIdx = routeStations.findIndex((s) => s.stnCode === boardingCode.toUpperCase());
      const dIdx = routeStations.findIndex((s) => s.stnCode === destinationCode.toUpperCase());
      if (bIdx !== -1 && dIdx !== -1 && (routeIdx < bIdx || routeIdx > dIdx)) {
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
    reason:
      anvtStatus === 'current'
        ? 'Train is currently at Anand Vihar Terminal (ANVT).'
        : 'Train is scheduled to arrive at Anand Vihar Terminal (ANVT).',
    anvtStopDetails,
    anvtStatus,
  };
}

/**
 * Resolves all `/api/*` requests standalone inside the Android Capacitor APK
 * directly via Supabase and RailKit APIs (works seamlessly on 4G/5G mobile data
 * without requiring a local laptop backend).
 */
export function initNativeApiBridge() {
  if (typeof window === 'undefined') return;
  const cap = (window as any).Capacitor;
  if (!cap?.isNativePlatform?.()) return;

  const originalFetch = window.fetch.bind(window);
  const jsonResponse = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });

  async function handleNativeRequest(rawUrl: string, init?: RequestInit): Promise<Response> {
    const method = String(init?.method || 'GET').toUpperCase();
    const urlObj = new URL(rawUrl, 'https://railquick.local');
    const apiPath = urlObj.pathname;
    const headers = new Headers(init?.headers || {});
    const body =
      init?.body && typeof init.body === 'string'
        ? (() => {
            try {
              return JSON.parse(init.body);
            } catch {
              return {};
            }
          })()
        : {};

    // 1. Direct Supabase routes (instant <250ms, zero LAN stall!)
    if (apiPath === '/api/health') {
      return jsonResponse({ ok: true, supabaseConnected: true, mode: 'apk-standalone' });
    }

    if (apiPath === '/api/store-status') {
      const [{ data: store }, { data: cfg }] = await Promise.all([
        supabase.from('store_settings').select('*').eq('station_code', 'ANVT').maybeSingle(),
        supabase.from('app_config').select('key,value').in('key', ['instagram_url', 'support_email', 'support_phone']),
      ]);
      const config = {
        instagram_url: 'https://www.instagram.com/railquick/',
        support_email: 'support@railquick.in',
        support_phone: '+91 8882779769',
      };
      (cfg || []).forEach((r: any) => {
        if (r.key in config && r.value) (config as any)[r.key] = r.value;
      });
      return jsonResponse({ store, config, source: 'supabase-direct' });
    }

    if (apiPath === '/api/catalog') {
      const [{ data: categories }, { data: products }] = await Promise.all([
        supabase.from('categories').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
        supabase.from('products').select('*').eq('in_stock', true).order('sort_order', { ascending: true }),
      ]);
      return jsonResponse({ categories: categories || [], products: products || [], source: 'supabase-direct' });
    }

    if (apiPath === '/api/orders' && method === 'GET') {
      const userId = headers.get('x-user-id');
      if (!userId) return jsonResponse({ success: true, orders: [] });
      const { data } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(25);
      return jsonResponse({ success: true, orders: data || [] });
    }

    if (apiPath === '/api/orders' && method === 'POST') {
      const trainNumber = String(body.train_number || '').trim();
      const coach = String(body.coach || '').trim();
      const seatNumber = String(body.seat_number || '').trim();
      const items = Array.isArray(body.items) ? body.items : [];
      if (!trainNumber || items.length === 0) {
        return jsonResponse({ success: false, error: 'Valid train run and cart item required.' }, 400);
      }
      if (!coach || coach.toLowerCase() === 'coach' || !seatNumber || seatNumber.toLowerCase() === 'select seat') {
        return jsonResponse({ success: false, error: 'Please enter a valid Coach and Seat number.' }, 400);
      }

      const { data: storeRow } = await supabase
        .from('store_settings')
        .select('is_open, closed_message')
        .eq('station_code', 'ANVT')
        .maybeSingle();
      if (storeRow && storeRow.is_open === false) {
        return jsonResponse({ success: false, storeClosed: true, error: storeRow.closed_message }, 409);
      }

      const orderCode = `RQ-${Math.floor(100000 + Math.random() * 900000)}`;
      const { data, error } = await supabase
        .from('orders')
        .insert({
          order_code: orderCode,
          user_id: body.user_id || null,
          user_email: body.user_email || null,
          user_name: body.user_name || null,
          pnr_number: body.pnr_number || null,
          journey_date: body.journey_date || null,
          train_number: trainNumber,
          train_name: String(body.train_name || ''),
          coach,
          seat_number: seatNumber,
          station_code: 'ANVT',
          station_name: 'Anand Vihar Terminal',
          items,
          item_total: Number(body.item_total || 0),
          delivery_fee: Number(body.delivery_fee || 0),
          grand_total: Number(body.grand_total || 0),
          payment_method: String(body.payment_method || 'UPI on Seat Delivery'),
          status: 'confirmed',
        })
        .select()
        .single();
      if (error) return jsonResponse({ success: false, error: error.message }, 400);
      return jsonResponse({ success: true, order: data });
    }

    const patchMatch = apiPath.match(/^\/api\/orders\/([^/]+)\/status$/);
    if (patchMatch && method === 'PATCH') {
      const idOrCode = decodeURIComponent(patchMatch[1]);
      const col = idOrCode.startsWith('RQ-') ? 'order_code' : 'id';
      const { data, error } = await supabase
        .from('orders')
        .update({ status: body.status })
        .eq(col, idOrCode)
        .select()
        .maybeSingle();
      if (error) return jsonResponse({ success: false, error: error.message }, 400);
      return jsonResponse({ success: true, order: data || { id: idOrCode, status: body.status } });
    }

    if (apiPath === '/api/suggest-product' && method === 'POST') {
      await supabase.from('product_suggestions').insert(body);
      return jsonResponse({ success: true });
    }
    if (apiPath === '/api/train-request' && method === 'POST') {
      await supabase.from('train_requests').insert(body);
      return jsonResponse({ success: true });
    }
    if (apiPath === '/api/contact' && method === 'POST') {
      await supabase.from('contact_messages').insert(body);
      return jsonResponse({ success: true });
    }

    // 2. Standalone RailKit Indian Railways endpoints (works over 4G/5G mobile data directly!)
    await ensureApkRailkitKey();

    const pnrMatch = apiPath.match(/^\/api\/pnr\/(\d+)$/);
    if (pnrMatch) {
      const pnr = pnrMatch[1];
      if (pnr.length !== 10) {
        return jsonResponse({ success: false, error: 'Please enter a valid 10-digit PNR number.' }, 400);
      }
      const pnrRes = await checkPNRStatus(pnr);
      if (!pnrRes || !pnrRes.success || !pnrRes.data) {
        return jsonResponse({ success: false, error: pnrRes?.error || 'Could not verify this PNR.' }, 404);
      }
      const pnrData = pnrRes.data;
      const trainNumber = String(pnrData?.train?.number || '').trim();
      const trainName = String(pnrData?.train?.name || 'Express Train').trim();
      const dateOfJourney = pnrData?.journey?.dateOfJourney || '';
      const formattedDate = toDDMMYYYY(dateOfJourney);
      const fp = Array.isArray(pnrData.passengers) ? pnrData.passengers[0] : null;
      const coach = fp?.current?.coach || fp?.booking?.coach || pnrData?.journey?.class || 'Coach';
      const berthNo = fp?.current?.berthNo || fp?.booking?.berthNo || '';
      const berthCode = fp?.current?.berthCode || fp?.booking?.berthCode || '';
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

      const userId = headers.get('x-user-id') || null;
      supabase.from('pnr_checks').insert({
        user_id: userId,
        lookup_type: 'pnr',
        pnr_number: pnr,
        train_number: trainNumber,
        train_name: trainName,
        journey_date: formattedDate,
        coach: String(coach),
        seat_number: String(seatDisplay),
        is_anvt_serviceable: serviceability.isArrivingAtAnvt,
        raw_summary: { source: pnrData?.journey?.source, destination: pnrData?.journey?.destination },
      }).then(() => {}, () => {});

      return jsonResponse({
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
    }

    const liveMatch = apiPath.match(/^\/api\/train\/(\d+)\/live$/);
    if (liveMatch) {
      const trainNo = liveMatch[1];
      const dateStr = toDDMMYYYY(urlObj.searchParams.get('date') || undefined);
      const autoFallback = urlObj.searchParams.get('exact') !== '1';
      if (trainNo.length !== 5) {
        return jsonResponse({ success: false, error: 'Please enter a valid 5-digit train number.' }, 400);
      }

      const cacheKey = `${trainNo}:${autoFallback ? 'auto' : dateStr}`;
      const cached = liveTrainCache.get(cacheKey);
      if (cached && Date.now() - cached.ts < LIVE_CACHE_TTL_MS) {
        return jsonResponse(cached.payload);
      }

      const [smartLive, infoRes] = await Promise.allSettled([
        trackTrainSmart(trainNo, dateStr, autoFallback),
        getTrainInfo(trainNo),
      ]);
      const liveData = smartLive.status === 'fulfilled' ? smartLive.value.data : null;
      const usedDate = smartLive.status === 'fulfilled' ? smartLive.value.usedDate : dateStr;
      const infoData = infoRes.status === 'fulfilled' && infoRes.value?.success ? infoRes.value.data : null;
      const routeStations = infoData ? extractRouteStations(infoData) : [];

      if (!liveData && (!infoData || !autoFallback)) {
        return jsonResponse(
          {
            success: false,
            error: !autoFallback
              ? `No active running train found for #${trainNo} on ${dateStr}. Select another running date.`
              : 'No live status found for this train number.',
          },
          404
        );
      }

      const timeline = Array.isArray(liveData?.timeline) ? liveData.timeline : [];
      const trainName = liveData?.trainName || infoData?.trainInfo?.train_name || `Train #${trainNo}`;
      const serviceability = evaluateAnvtServiceability({ routeStations, liveTimeline: timeline });

      const userId = headers.get('x-user-id') || null;
      supabase.from('pnr_checks').insert({
        user_id: userId,
        lookup_type: 'live_status',
        train_number: trainNo,
        train_name: trainName,
        journey_date: usedDate,
        is_anvt_serviceable: serviceability.isArrivingAtAnvt,
        raw_summary: { statusNote: liveData?.statusNote || null, currentStationCode: liveData?.currentStationCode || null },
      }).then(() => {}, () => {});

      const payload = {
        success: true,
        data: {
          trainNumber: trainNo,
          trainName,
          date: usedDate,
          statusNote: liveData?.statusNote || 'Live running status synced',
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
      liveTrainCache.set(cacheKey, { ts: Date.now(), payload });
      return jsonResponse(payload);
    }

    if (apiPath === '/api/train/search') {
      const q = String(urlObj.searchParams.get('q') || '').trim();
      if (q.length < 2) return jsonResponse({ success: true, trains: [] });
      const cached = searchTrainCache.get(q.toLowerCase());
      if (cached && Date.now() - cached.ts < SEARCH_CACHE_TTL_MS) {
        return jsonResponse({ success: true, trains: cached.trains });
      }
      const result = /^\d+$/.test(q) ? await trainByNumber(q) : await trainsByName(q);
      const list = Array.isArray(result?.data) ? result.data : Array.isArray(result?.data?.trains) ? result.data.trains : [];
      searchTrainCache.set(q.toLowerCase(), { ts: Date.now(), trains: list });
      return jsonResponse({ success: true, trains: list });
    }

    const stationMatch = apiPath.match(/^\/api\/station\/([^/]+)\/live$/);
    if (stationMatch) {
      const code = stationMatch[1].toUpperCase();
      const hrsNum = Number(urlObj.searchParams.get('hours') || 4);
      const validHours = hrsNum === 2 || hrsNum === 8 ? hrsNum : 4;
      const result = await liveAtStation(code, validHours as 2 | 4 | 8);
      return jsonResponse(result);
    }

    return jsonResponse({ success: false, error: 'Unsupported endpoint in offline bridge.' }, 404);
  }

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const rawUrl = typeof input === 'string' ? input : input instanceof Request ? input.url : String(input);

    // Route direct RailKit HTTPS calls through native Android HttpURLConnection so custom SDK headers bypass WebView CORS preflight!
    if (rawUrl.startsWith('https://api.railkit.in') || rawUrl.startsWith('http://api.railkit.in')) {
      try {
        const hdrs: Record<string, string> = {};
        if (init?.headers) {
          new Headers(init.headers).forEach((v, k) => {
            hdrs[k] = v;
          });
        }
        const nativeRes = await nativeHttpFetch(rawUrl, {
          method: String(init?.method || 'GET').toUpperCase(),
          headers: hdrs,
          body: typeof init?.body === 'string' ? init.body : undefined,
        });
        return new Response(nativeRes.body || '{}', {
          status: nativeRes.status || 200,
          headers: { 'Content-Type': nativeRes.contentType || 'application/json' },
        });
      } catch (e: any) {
        return jsonResponse({ success: false, error: e?.message || 'Unable to reach RailKit telemetry.' }, 502);
      }
    }

    if (!rawUrl.startsWith('/api/')) {
      return originalFetch(input, init);
    }
    try {
      return await handleNativeRequest(rawUrl, init);
    } catch (e: any) {
      return jsonResponse({ success: false, error: e?.message || 'Unable to reach service. Check mobile network.' }, 500);
    }
  };
}
