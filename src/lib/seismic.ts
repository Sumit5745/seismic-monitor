import type { EarthquakeEvent } from '../api/types';

export type SeverityLevel = 'minor' | 'light' | 'moderate' | 'strong' | 'major';
export type AnomalyReason = 'strong' | 'shallow' | 'cluster' | 'tsunami';
export type AlertLevel = 'normal' | 'watch' | 'warning' | 'critical';

export interface UnusualEvent {
  event: EarthquakeEvent;
  reasons: AnomalyReason[];
  summary: string;
}

export interface ClusterGroup {
  id: string;
  region: string;
  count: number;
  maxMagnitude: number;
  centroid: {
    lat: number;
    lon: number;
  };
  eventIds: string[];
}

export interface AnomalyAnalysis {
  unusualEvents: UnusualEvent[];
  clusters: ClusterGroup[];
  anomalyMap: Record<string, AnomalyReason[]>;
  reasonCounts: Record<AnomalyReason, number>;
}

export interface ActionCard {
  level: AlertLevel;
  label: string;
  title: string;
  trigger: string;
  actions: string[];
}

export interface AlertSummary {
  level: AlertLevel;
  headline: string;
  rationale: string;
  activeCard: ActionCard;
  allCards: ActionCard[];
}

export interface MagnitudeBucket {
  range: string;
  label: string;
  severity: SeverityLevel;
  count: number;
  unusualCount: number;
}

export interface HourlyActivityPoint {
  hourLabel: string;
  count: number;
  unusualCount: number;
  maxMagnitude: number;
}

export interface RegionSummary {
  region: string;
  count: number;
  maxMagnitude: number | null;
  avgDepthKm: number;
  sharePct: number;
  unusualCount: number;
  centroidLat: number;
  centroidLon: number;
}

export type SortField = 'time' | 'magnitude' | 'depth' | 'place';
export type SortDirection = 'asc' | 'desc';
export type AnomalyFilter = 'all' | 'any' | AnomalyReason;

export interface EventFilters {
  minMagnitude: number;
  regionQuery: string;
  anomalyFilter: AnomalyFilter;
}

export interface EventSort {
  field: SortField;
  direction: SortDirection;
}

const EARTH_RADIUS_KM = 6371;
const CLUSTER_RADIUS_KM = 50;
const CLUSTER_WINDOW_MS = 6 * 60 * 60 * 1000;
const CLUSTER_MIN_EVENTS = 4;

export function classifySeverity(magnitude: number | null): SeverityLevel {
  if (magnitude === null || !Number.isFinite(magnitude) || magnitude < 2.5) {
    return 'minor';
  }
  if (magnitude < 4.5) {
    return 'light';
  }
  if (magnitude < 5.0) {
    return 'moderate';
  }
  if (magnitude < 6.0) {
    return 'strong';
  }
  return 'major';
}

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

function findSpatialClusters(events: EarthquakeEvent[]): {
  clusters: ClusterGroup[];
  clusteredIds: Set<string>;
} {
  const sorted = [...events].sort((a, b) => b.time - a.time);
  const visited = new Set<string>();
  const clusteredIds = new Set<string>();
  const clusters: ClusterGroup[] = [];

  for (const seed of sorted) {
    if (visited.has(seed.id)) {
      continue;
    }

    const neighbors = sorted.filter(
      (candidate) =>
        Math.abs(candidate.time - seed.time) <= CLUSTER_WINDOW_MS &&
        haversineDistanceKm(
          seed.latitude,
          seed.longitude,
          candidate.latitude,
          candidate.longitude,
        ) <= CLUSTER_RADIUS_KM,
    );

    if (neighbors.length < CLUSTER_MIN_EVENTS) {
      continue;
    }

    for (const member of neighbors) {
      visited.add(member.id);
      clusteredIds.add(member.id);
    }

    const latSum = neighbors.reduce((sum, item) => sum + item.latitude, 0);
    const lonSum = neighbors.reduce((sum, item) => sum + item.longitude, 0);
    const maxMagnitude = neighbors.reduce(
      (max, item) => (item.magnitude !== null && item.magnitude > max ? item.magnitude : max),
      0,
    );

    clusters.push({
      id: `cluster-${seed.id}`,
      region: seed.region,
      count: neighbors.length,
      maxMagnitude,
      centroid: {
        lat: latSum / neighbors.length,
        lon: lonSum / neighbors.length,
      },
      eventIds: neighbors.map((item) => item.id),
    });
  }

  clusters.sort((a, b) => b.count - a.count || b.maxMagnitude - a.maxMagnitude);
  return { clusters, clusteredIds };
}

function describeAnomalyReasons(
  event: EarthquakeEvent,
  reasons: AnomalyReason[],
): string {
  const labels: string[] = [];
  if (reasons.includes('tsunami')) {
    labels.push('Tsunami flag active');
  }
  if (reasons.includes('strong')) {
    const magText = event.magnitude !== null ? `M${event.magnitude.toFixed(1)}` : 'M5.0+';
    labels.push(`Strong event (${magText})`);
  }
  if (reasons.includes('shallow')) {
    labels.push(`Shallow depth (${event.depthKm.toFixed(1)} km) with M4.0+`);
  }
  if (reasons.includes('cluster')) {
    labels.push('Part of localized 6h swarm');
  }
  return labels.join(' · ');
}

export function detectAnomalies(events: EarthquakeEvent[]): AnomalyAnalysis {
  const { clusters, clusteredIds } = findSpatialClusters(events);
  const anomalyMap: Record<string, AnomalyReason[]> = {};
  const unusualEvents: UnusualEvent[] = [];
  const reasonCounts: Record<AnomalyReason, number> = {
    tsunami: 0,
    strong: 0,
    shallow: 0,
    cluster: 0,
  };

  for (const event of events) {
    const reasons: AnomalyReason[] = [];

    if (event.tsunami) {
      reasons.push('tsunami');
      reasonCounts.tsunami += 1;
    }
    if (event.magnitude !== null && event.magnitude >= 5.0) {
      reasons.push('strong');
      reasonCounts.strong += 1;
    }
    if (
      event.depthKm <= 10 &&
      event.magnitude !== null &&
      event.magnitude >= 4.0
    ) {
      reasons.push('shallow');
      reasonCounts.shallow += 1;
    }
    if (clusteredIds.has(event.id)) {
      reasons.push('cluster');
      reasonCounts.cluster += 1;
    }

    if (reasons.length > 0) {
      anomalyMap[event.id] = reasons;
      unusualEvents.push({
        event,
        reasons,
        summary: describeAnomalyReasons(event, reasons),
      });
    }
  }

  const reasonWeight: Record<AnomalyReason, number> = {
    tsunami: 4,
    strong: 3,
    shallow: 2,
    cluster: 1,
  };

  unusualEvents.sort((a, b) => {
    const scoreA = a.reasons.reduce((acc, r) => acc + reasonWeight[r], 0);
    const scoreB = b.reasons.reduce((acc, r) => acc + reasonWeight[r], 0);
    if (scoreB !== scoreA) {
      return scoreB - scoreA;
    }
    const magA = a.event.magnitude ?? -Infinity;
    const magB = b.event.magnitude ?? -Infinity;
    if (magB !== magA) {
      return magB - magA;
    }
    return b.event.time - a.event.time;
  });

  return { unusualEvents, clusters, anomalyMap, reasonCounts };
}

export const ALERT_ACTION_CARDS: ActionCard[] = [
  {
    level: 'normal',
    label: 'Normal',
    title: 'Routine Monitoring',
    trigger: 'No M4.0+ shallow ruptures, swarms, or tsunami advisories.',
    actions: [
      'Keep emergency water, flashlight, and offline contacts accessible.',
      'Verify building gas shut-off wrench and heavy furniture anchors.',
      'Review local seismic notification settings on mobile devices.',
    ],
  },
  {
    level: 'watch',
    label: 'Watch',
    title: 'Localized Swarm or Shallow Activity',
    trigger: '4+ events within 50 km in 6h, or shallow M4.0–M4.9 rupture.',
    actions: [
      'Monitor follow-up foreshocks or aftershocks in the flagged region.',
      'Secure fragile items on high shelves and keep shoes beside the bed.',
      'Confirm family check-in channels and nearest safe open staging area.',
    ],
  },
  {
    level: 'warning',
    label: 'Warning',
    title: 'Strong Seismic Event (M5.0–M5.9)',
    trigger: 'Magnitude 5.0+ event detected with potential local shaking.',
    actions: [
      'Inspect walls, chimneys, and utility lines for cracks or gas odor.',
      'Expect noticeable aftershocks over the next 24–72 hours.',
      'Avoid unreinforced masonry buildings and follow local civil notices.',
    ],
  },
  {
    level: 'critical',
    label: 'Critical',
    title: 'Major Quake (M6.0+) or Tsunami Flag',
    trigger: 'Tsunami advisory active or magnitude 6.0+ earthquake recorded.',
    actions: [
      'Coastal zones: move to higher ground immediately—do not wait for sirens.',
      'If shaking starts, Drop, Cover, and Hold On away from windows.',
      'Follow official NOAA/PTWC and USGS bulletins; keep roadways clear for responders.',
    ],
  },
];

export function deriveAlertSummary(
  events: EarthquakeEvent[],
  analysis: AnomalyAnalysis,
): AlertSummary {
  const hasTsunami = events.some((event) => event.tsunami);
  const maxMagEvent = events.reduce<EarthquakeEvent | null>((best, curr) => {
    if (curr.magnitude === null) {
      return best;
    }
    if (!best || best.magnitude === null || curr.magnitude > best.magnitude) {
      return curr;
    }
    return best;
  }, null);

  const hasMajor = maxMagEvent !== null && (maxMagEvent.magnitude ?? 0) >= 6.0;
  const hasStrong = analysis.unusualEvents.some((item) =>
    item.reasons.includes('strong'),
  );
  const hasShallow = analysis.unusualEvents.some((item) =>
    item.reasons.includes('shallow'),
  );
  const hasCluster = analysis.clusters.length > 0;

  let level: AlertLevel = 'normal';
  let headline = 'Background seismicity within expected range';
  let rationale =
    'No M5.0+ earthquakes, shallow M4.0+ ruptures, dense 6h clusters, or tsunami advisories in the past 24 hours.';

  if (hasTsunami || hasMajor) {
    level = 'critical';
    headline = hasTsunami
      ? 'Tsunami advisory flag detected in live feed'
      : `Major M${(maxMagEvent?.magnitude ?? 6.0).toFixed(1)} earthquake recorded`;
    rationale = hasTsunami
      ? 'USGS flagged at least one event with an active tsunami indicator. Follow coastal bulletins immediately.'
      : `Strongest rupture in ${maxMagEvent?.place ?? 'active zone'} crosses the M6.0 critical threshold.`;
  } else if (hasStrong) {
    level = 'warning';
    const strongCount = analysis.unusualEvents.filter((item) =>
      item.reasons.includes('strong'),
    ).length;
    headline = `${strongCount} strong earthquake${strongCount > 1 ? 's' : ''} (M5.0+) in the last 24h`;
    rationale = `Peak event at M${(maxMagEvent?.magnitude ?? 5.0).toFixed(1)} near ${maxMagEvent?.place ?? 'unknown location'}.`;
  } else if (hasShallow || hasCluster) {
    level = 'watch';
    const parts: string[] = [];
    if (hasCluster) {
      parts.push(
        `${analysis.clusters.length} localized cluster${analysis.clusters.length > 1 ? 's' : ''}`,
      );
    }
    if (hasShallow) {
      parts.push('shallow M4.0+ rupture activity');
    }
    headline = `Elevated seismic pattern: ${parts.join(' and ')}`;
    rationale =
      'Swarms or shallow moderate events warrant closer monitoring for escalating aftershocks.';
  }

  const activeCard =
    ALERT_ACTION_CARDS.find((card) => card.level === level) ?? ALERT_ACTION_CARDS[0]!;

  return {
    level,
    headline,
    rationale,
    activeCard,
    allCards: ALERT_ACTION_CARDS,
  };
}

export function buildMagnitudeBuckets(
  events: EarthquakeEvent[],
  anomalyMap: Record<string, AnomalyReason[]> = {},
): MagnitudeBucket[] {
  const buckets: MagnitudeBucket[] = [
    { range: '<1.0', label: '< 1.0', severity: 'minor', count: 0, unusualCount: 0 },
    { range: '1.0-1.9', label: '1.0–1.9', severity: 'minor', count: 0, unusualCount: 0 },
    { range: '2.0-2.9', label: '2.0–2.9', severity: 'light', count: 0, unusualCount: 0 },
    { range: '3.0-3.9', label: '3.0–3.9', severity: 'light', count: 0, unusualCount: 0 },
    { range: '4.0-4.9', label: '4.0–4.9', severity: 'moderate', count: 0, unusualCount: 0 },
    { range: '5.0+', label: '5.0+', severity: 'strong', count: 0, unusualCount: 0 },
  ];

  for (const event of events) {
    const mag = event.magnitude;
    if (mag === null) {
      continue;
    }

    let idx = 0;
    if (mag < 1) idx = 0;
    else if (mag < 2) idx = 1;
    else if (mag < 3) idx = 2;
    else if (mag < 4) idx = 3;
    else if (mag < 5) idx = 4;
    else idx = 5;

    const bucket = buckets[idx];
    if (bucket) {
      bucket.count += 1;
      if (anomalyMap[event.id]?.length) {
        bucket.unusualCount += 1;
      }
    }
  }

  return buckets;
}

export function buildHourlyTimeline(
  events: EarthquakeEvent[],
  anomalyMap: Record<string, AnomalyReason[]> = {},
  nowMs: number = Date.now(),
): HourlyActivityPoint[] {
  const hourMs = 3_600_000;
  const endHour = Math.floor(nowMs / hourMs) * hourMs;
  const startHour = endHour - 23 * hourMs;

  const slots: HourlyActivityPoint[] = Array.from({ length: 24 }, (_, idx) => {
    const slotStart = startHour + idx * hourMs;
    const date = new Date(slotStart);
    const hour = date.getHours().toString().padStart(2, '0');
    return {
      hourLabel: `${hour}:00`,
      count: 0,
      unusualCount: 0,
      maxMagnitude: 0,
    };
  });

  for (const event of events) {
    const eventHour = Math.floor(event.time / hourMs) * hourMs;
    const slotIndex = Math.floor((eventHour - startHour) / hourMs);
    if (slotIndex < 0 || slotIndex >= slots.length) {
      continue;
    }
    const slot = slots[slotIndex];
    if (!slot) {
      continue;
    }
    slot.count += 1;
    if (anomalyMap[event.id]?.length) {
      slot.unusualCount += 1;
    }
    if (event.magnitude !== null && event.magnitude > slot.maxMagnitude) {
      slot.maxMagnitude = event.magnitude;
    }
  }

  return slots;
}

export function aggregateRegions(
  events: EarthquakeEvent[],
  anomalyMap: Record<string, AnomalyReason[]> = {},
): RegionSummary[] {
  if (events.length === 0) {
    return [];
  }

  const groups = new Map<
    string,
    {
      count: number;
      maxMagnitude: number | null;
      depthSum: number;
      latSum: number;
      lonSum: number;
      unusualCount: number;
    }
  >();

  for (const event of events) {
    const existing = groups.get(event.region);
    const isUnusual = Boolean(anomalyMap[event.id]?.length);

    if (!existing) {
      groups.set(event.region, {
        count: 1,
        maxMagnitude: event.magnitude,
        depthSum: event.depthKm,
        latSum: event.latitude,
        lonSum: event.longitude,
        unusualCount: isUnusual ? 1 : 0,
      });
    } else {
      existing.count += 1;
      if (
        event.magnitude !== null &&
        (existing.maxMagnitude === null || event.magnitude > existing.maxMagnitude)
      ) {
        existing.maxMagnitude = event.magnitude;
      }
      existing.depthSum += event.depthKm;
      existing.latSum += event.latitude;
      existing.lonSum += event.longitude;
      if (isUnusual) {
        existing.unusualCount += 1;
      }
    }
  }

  const total = events.length;
  const summaries: RegionSummary[] = [];

  for (const [region, data] of groups.entries()) {
    summaries.push({
      region,
      count: data.count,
      maxMagnitude: data.maxMagnitude,
      avgDepthKm: data.depthSum / data.count,
      sharePct: (data.count / total) * 100,
      unusualCount: data.unusualCount,
      centroidLat: data.latSum / data.count,
      centroidLon: data.lonSum / data.count,
    });
  }

  summaries.sort((a, b) => {
    if (b.count !== a.count) {
      return b.count - a.count;
    }
    return (b.maxMagnitude ?? -Infinity) - (a.maxMagnitude ?? -Infinity);
  });

  return summaries;
}

export function filterAndSortEvents(
  events: EarthquakeEvent[],
  filters: EventFilters,
  sort: EventSort,
  anomalyMap: Record<string, AnomalyReason[]> = {},
): EarthquakeEvent[] {
  const query = filters.regionQuery.trim().toLowerCase();

  const filtered = events.filter((event) => {
    if (filters.minMagnitude > 0) {
      if (event.magnitude === null || event.magnitude < filters.minMagnitude) {
        return false;
      }
    }
    if (filters.anomalyFilter !== 'all') {
      const reasons = anomalyMap[event.id];
      if (!reasons || reasons.length === 0) {
        return false;
      }
      if (
        filters.anomalyFilter !== 'any' &&
        !reasons.includes(filters.anomalyFilter)
      ) {
        return false;
      }
    }
    if (query.length > 0) {
      const matchesPlace = event.place.toLowerCase().includes(query);
      const matchesRegion = event.region.toLowerCase().includes(query);
      if (!matchesPlace && !matchesRegion) {
        return false;
      }
    }
    return true;
  });

  const dir = sort.direction === 'asc' ? 1 : -1;

  filtered.sort((a, b) => {
    switch (sort.field) {
      case 'time':
        return (a.time - b.time) * dir;
      case 'magnitude': {
        const magA = a.magnitude ?? -Infinity;
        const magB = b.magnitude ?? -Infinity;
        return (magA - magB) * dir;
      }
      case 'depth':
        return (a.depthKm - b.depthKm) * dir;
      case 'place':
        return a.place.localeCompare(b.place) * dir;
    }
  });

  return filtered;
}
