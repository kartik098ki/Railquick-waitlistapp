import type { JourneyContext } from '../types';

export interface AnvtCutoffState {
  hasValidEta: boolean;
  isOriginAnvt: boolean;
  targetTimeLabel: string | null;
  minutesRemaining: number | null;
  secondsRemaining: number | null;
  formattedCountdown: string | null;
  isWithin15MinCutoff: boolean;
  hasPassedAnvt: boolean;
  isOrderingClosed: boolean;
  cutoffReason: string | null;
}

const MONTHS: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

function getIstParts(date: Date) {
  // IST is fixed UTC +05:30 year-round
  const istMs = date.getTime() + 5.5 * 3600 * 1000;
  const d = new Date(istMs);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth(),
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    second: d.getUTCSeconds(),
  };
}

function buildIstTimestamp(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): number {
  return Date.UTC(year, month, day, hour, minute, 0) - 5.5 * 3600 * 1000;
}

function parseJourneyFallbackDate(journey: JourneyContext, refNow: Date): {
  year: number;
  month: number;
  day: number;
} {
  const ist = getIstParts(refNow);
  const raw = (journey.dateOfJourney || journey.formattedDate || '').trim();
  // Try YYYY-MM-DD
  let m = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) {
    return { year: Number(m[1]), month: Number(m[2]) - 1, day: Number(m[3]) };
  }
  // Try DD-MM-YYYY or DD/MM/YYYY
  m = raw.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (m) {
    return { year: Number(m[3]), month: Number(m[2]) - 1, day: Number(m[1]) };
  }
  // Try "15 Dec" or "15-Dec"
  m = raw.match(/(\d{1,2})[\s-]+([A-Za-z]{3})/);
  if (m && MONTHS[m[2].toLowerCase()] !== undefined) {
    return {
      year: ist.year,
      month: MONTHS[m[2].toLowerCase()],
      day: Number(m[1]),
    };
  }
  return { year: ist.year, month: ist.month, day: ist.day };
}

function parseRailkitTimeString(
  rawTime: string | undefined,
  journey: JourneyContext,
  now: Date,
): number | null {
  if (!rawTime) return null;
  const clean = rawTime.trim();
  if (!clean || /^(--|src|dstn|n\/a)$/i.test(clean)) return null;

  const hmMatch = clean.match(/(\d{1,2}):(\d{2})/);
  if (!hmMatch) return null;

  const hour = Number(hmMatch[1]);
  const minute = Number(hmMatch[2]);
  if (hour > 23 || minute > 59) return null;

  const istNow = getIstParts(now);

  // Case 1: explicit "HH:MM DD-MMM-YYYY" or "HH:MM DD-MMM"
  const dmMatch = clean.match(/(\d{1,2})[\s-]+([A-Za-z]{3})(?:[\s-]+(\d{4}))?/);
  if (dmMatch && MONTHS[dmMatch[2].toLowerCase()] !== undefined) {
    const day = Number(dmMatch[1]);
    const month = MONTHS[dmMatch[2].toLowerCase()];
    let year = dmMatch[3] ? Number(dmMatch[3]) : istNow.year;
    if (!dmMatch[3]) {
      // Handle year wraparound around Dec -> Jan
      if (istNow.month === 11 && month === 0) year += 1;
      else if (istNow.month === 0 && month === 11) year -= 1;
    }
    return buildIstTimestamp(year, month, day, hour, minute);
  }

  // Case 2: time only ("16:50"), check ANVT status & journey date
  const baseDate = parseJourneyFallbackDate(journey, now);
  let ts = buildIstTimestamp(baseDate.year, baseDate.month, baseDate.day, hour, minute);

  // If upcoming and calculated time is > 8h behind now, it likely refers to next day's arrival
  if (
    journey.serviceability?.anvtStatus === 'upcoming' &&
    ts < now.getTime() - 8 * 3600 * 1000
  ) {
    ts += 24 * 3600 * 1000;
  }
  return ts;
}

export function formatCountdownLabel(totalSeconds: number): string {
  if (totalSeconds <= 0) return '00m 00s';
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs >= 24) {
    const days = Math.floor(hrs / 24);
    const remH = hrs % 24;
    return `${days}d ${remH}h ${mins}m`;
  }
  if (hrs > 0) {
    return `${hrs}h ${pad(mins)}m ${pad(secs)}s`;
  }
  return `${pad(mins)}m ${pad(secs)}s`;
}

export function computeAnvtCutoffState(
  journey: JourneyContext | null,
  nowMs: number = Date.now(),
): AnvtCutoffState {
  if (!journey || !journey.serviceability?.isAnvtOnRoute) {
    return {
      hasValidEta: false,
      isOriginAnvt: false,
      targetTimeLabel: null,
      minutesRemaining: null,
      secondsRemaining: null,
      formattedCountdown: null,
      isWithin15MinCutoff: false,
      hasPassedAnvt: false,
      isOrderingClosed: false,
      cutoffReason: null,
    };
  }

  const anvtStop = journey.serviceability.anvtStopDetails;
  const anvtTimeline = journey.timeline?.find(
    (t) => t.stationCode?.toUpperCase() === 'ANVT',
  );
  const anvtRoute = journey.routeStations?.find(
    (r) => r.stnCode?.toUpperCase() === 'ANVT',
  );

  const rawArrival =
    anvtTimeline?.arrival?.actual ||
    anvtTimeline?.arrival?.scheduled ||
    anvtStop?.arrival ||
    anvtRoute?.arrival ||
    '';
  const rawDeparture =
    anvtTimeline?.departure?.actual ||
    anvtTimeline?.departure?.scheduled ||
    anvtStop?.departure ||
    anvtRoute?.departure ||
    '';

  const isOriginAnvt =
    /^src$/i.test(rawArrival.trim()) ||
    anvtStop?.arrival?.toUpperCase() === 'SRC' ||
    journey.originCode?.toUpperCase() === 'ANVT';

  const targetRaw = isOriginAnvt ? rawDeparture : rawArrival;
  const nowDate = new Date(nowMs);
  const targetTs = parseRailkitTimeString(targetRaw, journey, nowDate);
  const passedStatus =
    journey.serviceability.anvtStatus === 'passed' ||
    anvtTimeline?.status === 'passed';

  if (passedStatus) {
    return {
      hasValidEta: Boolean(targetRaw && targetRaw !== '--'),
      isOriginAnvt,
      targetTimeLabel: targetRaw || null,
      minutesRemaining: 0,
      secondsRemaining: 0,
      formattedCountdown: 'Departed ANVT',
      isWithin15MinCutoff: false,
      hasPassedAnvt: true,
      isOrderingClosed: true,
      cutoffReason: 'Train has already crossed Anand Vihar Terminal (ANVT).',
    };
  }

  if (targetTs === null) {
    return {
      hasValidEta: false,
      isOriginAnvt,
      targetTimeLabel: targetRaw && targetRaw !== '--' ? targetRaw : null,
      minutesRemaining: null,
      secondsRemaining: null,
      formattedCountdown: null,
      isWithin15MinCutoff: false,
      hasPassedAnvt: false,
      isOrderingClosed: false,
      cutoffReason: null,
    };
  }

  const diffMs = targetTs - nowMs;
  const secondsRemaining = Math.max(0, Math.floor(diffMs / 1000));
  const minutesRemaining = Math.floor(diffMs / 60000);

  if (diffMs <= 0) {
    // At ANVT or past scheduled arrival while not yet marked passed
    const withinHaltWindow = Math.abs(diffMs) <= 20 * 60 * 1000 && journey.serviceability.anvtStatus === 'current';
    return {
      hasValidEta: true,
      isOriginAnvt,
      targetTimeLabel: targetRaw,
      minutesRemaining: 0,
      secondsRemaining: 0,
      formattedCountdown: withinHaltWindow ? 'At ANVT Platform' : 'Arrived ANVT',
      isWithin15MinCutoff: true,
      hasPassedAnvt: !withinHaltWindow,
      isOrderingClosed: true,
      cutoffReason:
        'Ordering closed — We need 15 mins before ANVT arrival to prepare & pack your order.',
    };
  }

  const isWithin15MinCutoff = diffMs <= 15 * 60 * 1000;
  return {
    hasValidEta: true,
    isOriginAnvt,
    targetTimeLabel: targetRaw,
    minutesRemaining,
    secondsRemaining,
    formattedCountdown: formatCountdownLabel(secondsRemaining),
    isWithin15MinCutoff,
    hasPassedAnvt: false,
    isOrderingClosed: isWithin15MinCutoff,
    cutoffReason: isWithin15MinCutoff
      ? 'Ordering closed — We need 15 mins before ANVT arrival to prepare & pack your order.'
      : null,
  };
}

/**
 * True once the passenger's journey is over: their destination station (PNR) or the train's last
 * stop (live-status journeys) has been passed.
 */
export function isJourneyFinished(journey: JourneyContext | null): boolean {
  if (!journey) return true;
  const tl = journey.timeline;
  if (!tl || tl.length === 0) return false;
  const last = tl[tl.length - 1];
  const destCode = (journey.destinationCode || last?.stationCode || '').toUpperCase();
  const dest = tl.find((t) => t.stationCode?.toUpperCase() === destCode);
  if (dest?.status === 'passed') return true;
  if (!journey.destinationCode && last?.status === 'passed') return true;
  return false;
}

export function isJourneyCompletedOrStale(
  journey: JourneyContext | null,
  savedAtMs?: number,
): boolean {
  if (!journey) return true;

  // Multi-day journeys stay pinned; anything older than 5 days is certainly over
  if (savedAtMs && Date.now() - savedAtMs > 120 * 3600 * 1000) {
    return true;
  }

  // Snapshot already showed the journey finished and it was saved a while ago
  if (isJourneyFinished(journey) && (!savedAtMs || Date.now() - savedAtMs > 2 * 3600 * 1000)) {
    return true;
  }

  return false;
}
