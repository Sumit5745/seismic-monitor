import type { EarthquakeEvent } from '../api/types';
import {
  UI_LIMITS,
  type AnomalyReason,
  type SeverityLevel,
} from './constants';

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

export function isAnomalyFilter(value: string): value is AnomalyFilter {
  return (
    value === 'all' ||
    value === 'any' ||
    value === 'strong' ||
    value === 'shallow' ||
    value === 'cluster' ||
    value === 'tsunami'
  );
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
  const startHour = endHour - (UI_LIMITS.timelineHours - 1) * hourMs;

  const slots: HourlyActivityPoint[] = Array.from(
    { length: UI_LIMITS.timelineHours },
    (_, idx) => {
      const slotStart = startHour + idx * hourMs;
      const hour = new Date(slotStart).getHours().toString().padStart(2, '0');
      return {
        hourLabel: `${hour}:00`,
        count: 0,
        unusualCount: 0,
        maxMagnitude: 0,
      };
    },
  );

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

export interface PaginationRange {
  totalPages: number;
  safePage: number;
  startIndex: number;
  endIndex: number;
}

export function getPaginationRange(
  totalItems: number,
  currentPage: number,
  pageSize: number,
): PaginationRange {
  const safeSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * safeSize;
  const endIndex = Math.min(totalItems, startIndex + safeSize);

  return { totalPages, safePage, startIndex, endIndex };
}

export type PageItem = number | 'ellipsis';

export function buildPageItems(
  currentPage: number,
  totalPages: number,
): PageItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }

  const items: PageItem[] = [1];
  const windowStart = Math.max(2, currentPage - 1);
  const windowEnd = Math.min(totalPages - 1, currentPage + 1);

  if (windowStart > 2) {
    items.push('ellipsis');
  }

  for (let page = windowStart; page <= windowEnd; page += 1) {
    items.push(page);
  }

  if (windowEnd < totalPages - 1) {
    items.push('ellipsis');
  }

  items.push(totalPages);
  return items;
}
