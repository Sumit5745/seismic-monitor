import { FEED_CONFIG } from '../lib/constants';
import { extractRegion } from '../lib/format';
import type {
  EarthquakeEvent,
  EarthquakeFeedResult,
  UsgsAlertLevel,
} from './types';

export type ApiErrorCode =
  | 'ABORTED'
  | 'TIMEOUT'
  | 'HTTP_ERROR'
  | 'NETWORK'
  | 'INVALID_PAYLOAD';

export class EarthquakeApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status?: number;

  constructor(message: string, code: ApiErrorCode, status?: number) {
    super(message);
    this.name = 'EarthquakeApiError';
    this.code = code;
    this.status = status;
  }
}

interface CacheEntry {
  events: EarthquakeEvent[];
  generatedAt: number;
  fetchedAt: number;
}

let memoryCache: CacheEntry | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isUsgsAlert(value: unknown): value is UsgsAlertLevel {
  return (
    value === 'green' ||
    value === 'yellow' ||
    value === 'orange' ||
    value === 'red'
  );
}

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

function normalizeFeature(raw: unknown): EarthquakeEvent | null {
  if (!isRecord(raw) || raw.type !== 'Feature' || typeof raw.id !== 'string') {
    return null;
  }

  const props = raw.properties;
  const geom = raw.geometry;
  if (!isRecord(props) || !isRecord(geom)) {
    return null;
  }

  const coords = geom.coordinates;
  if (
    !Array.isArray(coords) ||
    coords.length < 3 ||
    typeof coords[0] !== 'number' ||
    typeof coords[1] !== 'number' ||
    typeof coords[2] !== 'number'
  ) {
    return null;
  }

  if (typeof props.time !== 'number') {
    return null;
  }

  const place =
    typeof props.place === 'string' && props.place.trim().length > 0
      ? props.place.trim()
      : 'Unclassified location';

  return {
    id: raw.id,
    magnitude:
      typeof props.mag === 'number' && Number.isFinite(props.mag) ? props.mag : null,
    place,
    region: extractRegion(place),
    time: props.time,
    updated: typeof props.updated === 'number' ? props.updated : props.time,
    url: typeof props.url === 'string' ? props.url : '',
    felt: typeof props.felt === 'number' ? props.felt : null,
    tsunami: props.tsunami === 1,
    usgsAlert: isUsgsAlert(props.alert) ? props.alert : null,
    status: typeof props.status === 'string' ? props.status : 'unknown',
    significance: typeof props.sig === 'number' ? props.sig : 0,
    magType: typeof props.magType === 'string' ? props.magType : null,
    longitude: coords[0],
    latitude: coords[1],
    depthKm: Number.isFinite(coords[2]) ? coords[2] : 0,
  };
}

export function parseUsgsPayload(payload: unknown): {
  events: EarthquakeEvent[];
  generatedAt: number;
} {
  if (!isRecord(payload) || payload.type !== 'FeatureCollection') {
    throw new EarthquakeApiError(
      'Unexpected USGS feed format: missing FeatureCollection',
      'INVALID_PAYLOAD',
    );
  }

  if (!Array.isArray(payload.features)) {
    throw new EarthquakeApiError(
      'Unexpected USGS feed format: features array missing',
      'INVALID_PAYLOAD',
    );
  }

  const events: EarthquakeEvent[] = [];
  for (const feature of payload.features) {
    const normalized = normalizeFeature(feature);
    if (normalized) {
      events.push(normalized);
    }
  }

  events.sort((a, b) => b.time - a.time);

  const generatedAt =
    isRecord(payload.metadata) && typeof payload.metadata.generated === 'number'
      ? payload.metadata.generated
      : Date.now();

  return { events, generatedAt };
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

    const validEvents = parsed.events.filter(isNormalizedEvent);
    const entry: CacheEntry = {
      events: validEvents,
      generatedAt: parsed.generatedAt,
      fetchedAt: parsed.fetchedAt,
    };
    memoryCache = entry;
    return entry;
  } catch {
    return null;
  }
}

function writeCachedEarthquakes(entry: CacheEntry): void {
  memoryCache = entry;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(FEED_CONFIG.cacheKey, JSON.stringify(entry));
    }
  } catch {
    // Storage quota or private mode unavailable
  }
}

export interface FetchEarthquakesOptions {
  signal?: AbortSignal;
  bypassCache?: boolean;
}

export async function fetchEarthquakes(
  options: FetchEarthquakesOptions = {},
): Promise<EarthquakeFeedResult> {
  const { signal, bypassCache = false } = options;

  if (!bypassCache) {
    const cached = readCachedEarthquakes();
    if (cached && Date.now() - cached.fetchedAt < FEED_CONFIG.cacheFreshMs) {
      return {
        ...cached,
        source: 'cache',
      };
    }
  }

  const requestController = new AbortController();
  let timedOut = false;

  const onParentAbort = () => {
    requestController.abort();
  };

  if (signal) {
    if (signal.aborted) {
      throw new EarthquakeApiError('Request aborted', 'ABORTED');
    }
    signal.addEventListener('abort', onParentAbort, { once: true });
  }

  const timeoutId = globalThis.setTimeout(() => {
    timedOut = true;
    requestController.abort();
  }, FEED_CONFIG.requestTimeoutMs);

  try {
    const response = await fetch(FEED_CONFIG.endpoint, {
      signal: requestController.signal,
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      throw new EarthquakeApiError(
        `USGS feed returned HTTP ${response.status}`,
        'HTTP_ERROR',
        response.status,
      );
    }

    const json: unknown = await response.json();
    const { events, generatedAt } = parseUsgsPayload(json);
    const entry: CacheEntry = {
      events,
      generatedAt,
      fetchedAt: Date.now(),
    };
    writeCachedEarthquakes(entry);

    return {
      ...entry,
      source: 'live',
    };
  } catch (err: unknown) {
    if (err instanceof EarthquakeApiError) {
      throw err;
    }
    if (timedOut) {
      throw new EarthquakeApiError(
        'USGS request timed out',
        'TIMEOUT',
      );
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new EarthquakeApiError('Request aborted', 'ABORTED');
    }
    const message =
      err instanceof Error ? err.message : 'Failed to reach USGS earthquake feed';
    throw new EarthquakeApiError(message, 'NETWORK');
  } finally {
    globalThis.clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener('abort', onParentAbort);
    }
  }
}
