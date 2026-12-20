import { FEED_CONFIG } from '../config/seismic';
import type { EarthquakeEvent } from '../types/earthquake';
import { isRecord } from './mapper';

export interface CacheEntry {
  events: EarthquakeEvent[];
  generatedAt: number;
  fetchedAt: number;
}

let memoryCache: CacheEntry | null = null;

function isNormalizedEvent(value: unknown): value is EarthquakeEvent {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.id === 'string' &&
    typeof value.place === 'string' &&
    typeof value.region === 'string' &&
    typeof value.time === 'number' &&
    typeof value.longitude === 'number' &&
    typeof value.latitude === 'number' &&
    typeof value.depthKm === 'number' &&
    typeof value.tsunami === 'boolean'
  );
}

export function readCachedEarthquakes(): CacheEntry | null {
  if (memoryCache) {
    return memoryCache;
  }

  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    const raw = window.localStorage.getItem(FEED_CONFIG.cacheKey);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (
      !isRecord(parsed) ||
      !Array.isArray(parsed.events) ||
      typeof parsed.generatedAt !== 'number' ||
      typeof parsed.fetchedAt !== 'number'
    ) {
      return null;
    }

    const entry: CacheEntry = {
      events: parsed.events.filter(isNormalizedEvent),
      generatedAt: parsed.generatedAt,
      fetchedAt: parsed.fetchedAt,
    };
    memoryCache = entry;
    return entry;
  } catch {
    return null;
  }
}

export function writeCachedEarthquakes(entry: CacheEntry): void {
  memoryCache = entry;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(FEED_CONFIG.cacheKey, JSON.stringify(entry));
    }
  } catch {
    // Storage quota or private mode unavailable
  }
}
