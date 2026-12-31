/* ============================================================================
   tambay. — Schedule AI Extraction Stub, Gap Finder & Usable-Time Engine
   Includes Haversine distance estimator + Mapbox Directions v5 route adapter.
   ============================================================================ */

import { DAYS_ORDER, SAMPLE_SCHEDULE } from './data.js';

const ROAD_DETOUR_FACTOR = 1.24;
const routeCache = new Map();

/** Convert "HH:MM" (24h) to minutes since midnight. */
export function parseTimeToMinutes(hhmm) {
  if (!hhmm || typeof hhmm !== 'string') return 0;
  const [h, m] = hhmm.split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

/** Format minutes since midnight to "1:30 PM". */
export function formatMinutes12h(totalMin) {
  const normalized = ((totalMin % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const m = normalized % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

/** Format "HH:MM" string to "1:30 PM". */
export function formatTime12h(hhmm) {
  return formatMinutes12h(parseTimeToMinutes(hhmm));
}

/** Format duration in minutes nicely (e.g., "1h 30m" or "40m"). */
export function formatDuration(mins) {
  const rounded = Math.max(0, Math.round(mins));
  if (rounded < 60) return `${rounded}m`;
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/**
 * Great-circle distance in kilometers between two WGS84 `{ lng, lat }` points.
 */
export function haversineKm(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad((b.lat ?? 0) - (a.lat ?? 0));
  const dLng = toRad((b.lng ?? 0) - (a.lng ?? 0));
  const lat1 = toRad(a.lat ?? 0);
  const lat2 = toRad(b.lat ?? 0);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Clean adapter stub for NVIDIA NIM (`nemotron-3-omni`) schedule extraction.
 * Replace internals with a fetch() to your serverless proxy later —
 * never place API keys in client-side code.
 */
export async function extractScheduleWithAI(file = null) {
  let previewUrl = null;
  if (file && typeof URL !== 'undefined' && URL.createObjectURL) {
    previewUrl = URL.createObjectURL(file);
  }

  const blocks = SAMPLE_SCHEDULE.map((b, idx) => ({
    ...b,
    id: `blk-${Date.now().toString(36)}-${idx}`,
  }));

  return {
    model: 'nvidia/nemotron-3-omni (demo stub)',
    blocks,
    previewUrl,
    isSample: !file,
  };
}

/**
 * Returns clean JSON matching the schema `nemotron-3-omni` returns.
 */
export function formatScheduleAsNemotronJSON(blocks) {
  const clean = (blocks || []).map(({ day, startTime, endTime, subject, room }) => ({
    day,
    startTime,
    endTime,
    subject,
    room: room || 'TBA',
  }));
  return JSON.stringify(clean, null, 2);
}

/**
 * Sort class blocks chronologically by day order and start time.
 */
export function sortBlocks(blocks) {
  return [...(blocks || [])].sort((a, b) => {
    const dayDiff = DAYS_ORDER.indexOf(a.day) - DAYS_ORDER.indexOf(b.day);
    if (dayDiff !== 0) return dayDiff;
    return parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime);
  });
}

/** Format minutes since midnight compactly without AM/PM (e.g. "10:15" or "2:00"). */
export function formatMinutesCompact(totalMin) {
  const normalized = ((totalMin % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const m = normalized % 60;
  const h12 = h24 % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')}`;
}

/**
 * Detect vacant class gaps >= 20 minutes between consecutive classes per day.
 */
export function computeGaps(blocks) {
  const sorted = sortBlocks(blocks);
  const byDay = new Map();

  for (const block of sorted) {
    if (!block.day || !block.startTime || !block.endTime) continue;
    const startMin = parseTimeToMinutes(block.startTime);
    const endMin = parseTimeToMinutes(block.endTime);
    if (endMin <= startMin) continue;
    if (!byDay.has(block.day)) byDay.set(block.day, []);
    byDay.get(block.day).push({ ...block, startMin, endMin });
  }

  const gaps = [];
  for (const day of DAYS_ORDER) {
    const list = byDay.get(day);
    if (!list || list.length < 2) continue;

    let furthestEnd = list[0].endMin;
    let prevSubject = list[0].subject;

    for (let i = 1; i < list.length; i++) {
      const curr = list[i];
      const gapDuration = curr.startMin - furthestEnd;
      if (gapDuration >= 20) {
        const durLabel = formatDuration(gapDuration);
        gaps.push({
          id: `gap-${day}-${furthestEnd}-${curr.startMin}`,
          day,
          startMin: furthestEnd,
          endMin: curr.startMin,
          startTime: `${String(Math.floor(furthestEnd / 60)).padStart(2, '0')}:${String(furthestEnd % 60).padStart(2, '0')}`,
          endTime: curr.startTime,
          durationMin: gapDuration,
          afterSubject: prevSubject,
          beforeSubject: curr.subject,
          label: `${durLabel} free · ${day} ${formatMinutesCompact(furthestEnd)}`,
          fullLabel: `${day} · ${formatMinutes12h(furthestEnd)}–${formatMinutes12h(curr.startMin)} (${durLabel})`,
        });
      }
      if (curr.endMin >= furthestEnd) {
        furthestEnd = curr.endMin;
        prevSubject = curr.subject;
      }
    }
  }

  return gaps;
}

/**
 * Synchronous Haversine + detour-factor routing estimator for instant list ranking.
 * Used alongside `fetchMapboxRoute(...)` which supplies real road geometry.
 */
export function getRouteEstimate(origin, spot, mode) {
  const distanceKm = Math.max(0.06, haversineKm(origin, spot) * ROAD_DETOUR_FACTOR);

  const travelMinRaw = (distanceKm / mode.speedKmh) * 60;
  const etaThere = Math.max(2, Math.round(travelMinRaw + mode.waitMin));
  const etaBack = Math.max(2, Math.round(travelMinRaw + mode.waitMin));

  const distanceLabel =
    distanceKm < 1
      ? `${Math.round(distanceKm * 1000)} m`
      : `${distanceKm.toFixed(1)} km`;

  return {
    distanceKm,
    distanceLabel,
    etaThere,
    etaBack,
    roundTripMin: etaThere + etaBack,
    isEstimated: Boolean(mode.estimated),
    modeId: mode.id,
  };
}

/**
 * Fetches a real road-following route geometry.
 * Uses Mapbox Directions v5 when a public token is configured, and falls back
 * seamlessly to free OSRM public routing when running keyless on MapLibre.
 */
export async function fetchMapboxRoute(origin, spot, mode, token = '') {
  if (!origin || !spot) return null;
  const profile = mode.mapboxProfile || 'walking';
  const osrmProfile = profile === 'cycling' ? 'bike' : profile === 'driving' ? 'car' : 'foot';
  const provider = token ? 'mapbox' : 'osrm';
  const cacheKey = `${provider}:${profile}:${origin.lng.toFixed(5)},${origin.lat.toFixed(5)}:${spot.lng.toFixed(5)},${spot.lat.toFixed(5)}`;
  if (routeCache.has(cacheKey)) return routeCache.get(cacheKey);

  const coords = `${origin.lng},${origin.lat};${spot.lng},${spot.lat}`;
  const url = token
    ? `https://api.mapbox.com/directions/v5/mapbox/${profile}/${coords}?geometries=geojson&overview=full&access_token=${encodeURIComponent(token)}`
    : `https://router.project-osrm.org/route/v1/${osrmProfile}/${coords}?geometries=geojson&overview=full`;

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const route = data?.routes?.[0];
    if (!route?.geometry?.coordinates?.length) return null;

    const result = {
      geometry: route.geometry,
      distanceKm: route.distance / 1000,
      travelMin: route.duration / 60,
    };
    routeCache.set(cacheKey, result);
    return result;
  } catch (err) {
    return null;
  }
}

/**
 * Evaluate whether a spot is open during the specified gap window.
 */
export function isSpotOpenForGap(spot, gap) {
  if (!gap) return true;
  if (Array.isArray(spot.days) && spot.days.length && !spot.days.includes(gap.day)) {
    return false;
  }

  const openMin = parseTimeToMinutes(spot.openTime);
  let closeMin = parseTimeToMinutes(spot.closeTime);
  if (closeMin <= openMin) {
    closeMin += 1440;
  }

  const windowStart = gap.startMin;
  const windowEnd = gap.endMin;

  if (windowStart >= openMin && windowStart < closeMin - 10) return true;
  if (windowEnd > openMin + 10 && windowEnd <= closeMin) return true;
  if (windowStart + 1440 >= openMin && windowStart + 1440 < closeMin - 10) return true;

  return false;
}

/**
 * Core Usable Hangout Time engine:
 * Usable Time = Gap Duration - (ETA_there + ETA_back + Buffer)
 */
export function evaluateSpotForGap(spot, gap, origin, mode, bufferMin = 12) {
  const route = getRouteEstimate(origin, spot, mode);

  if (!gap) {
    return {
      status: 'browse',
      isOpen: true,
      usableMin: null,
      bufferMin,
      gapDurationMin: null,
      badgeLabel: `${route.etaThere}m ${mode.shortName.toLowerCase()}`,
      shortLabel: 'Open browse',
      route,
    };
  }

  const isOpen = isSpotOpenForGap(spot, gap);
  const usableMin = gap.durationMin - (route.roundTripMin + bufferMin);
  const leaveByMin = gap.endMin - route.etaBack - bufferMin;
  const leaveByLabel = formatMinutesCompact(leaveByMin);

  if (!isOpen) {
    return {
      status: 'closed',
      isOpen: false,
      usableMin: Math.max(0, usableMin),
      bufferMin,
      gapDurationMin: gap.durationMin,
      leaveByLabel: null,
      badgeLabel: `Closed (${formatTime12h(spot.openTime)}–${formatTime12h(spot.closeTime)})`,
      shortLabel: 'Closed',
      route,
    };
  }

  if (usableMin >= 25) {
    return {
      status: 'doable',
      isOpen: true,
      usableMin,
      bufferMin,
      gapDurationMin: gap.durationMin,
      leaveByLabel,
      badgeLabel: `Stay ${usableMin}m · Leave by ${leaveByLabel}`,
      shortLabel: `~${usableMin}m stay`,
      route,
    };
  }

  if (usableMin >= 10) {
    return {
      status: 'tight',
      isOpen: true,
      usableMin,
      bufferMin,
      gapDurationMin: gap.durationMin,
      leaveByLabel,
      badgeLabel: `Stay ${usableMin}m · Leave by ${leaveByLabel}`,
      shortLabel: `~${usableMin}m tight`,
      route,
    };
  }

  return {
    status: 'too-tight',
    isOpen: true,
    usableMin,
    bufferMin,
    gapDurationMin: gap.durationMin,
    leaveByLabel,
    badgeLabel: usableMin <= 0 ? 'Too tight — trip eats gap' : `Too tight (~${usableMin}m left)`,
    shortLabel: 'Too tight',
    route,
  };
}
