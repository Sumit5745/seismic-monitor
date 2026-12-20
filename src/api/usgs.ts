import { API_ERROR_CODE, FEED_CONFIG, FEED_SOURCE } from '../constants';
import type { EarthquakeFeedResult } from '../types/earthquake';
import {
  readCachedEarthquakes,
  writeCachedEarthquakes,
  type CacheEntry,
} from './cache';
import { EarthquakeApiError } from './errors';
import { parseUsgsPayload } from './mapper';

export { readCachedEarthquakes } from './cache';
export { EarthquakeApiError } from './errors';
export { parseUsgsPayload } from './mapper';

export interface FetchEarthquakesOptions {
  signal?: AbortSignal;
  bypassCache?: boolean;
}

const TRANSIENT_HTTP_STATUSES = new Set([429, 500, 502, 503, 504]);
const RETRY_BASE_DELAY_MS = 250;

let inFlightLiveRequest: Promise<CacheEntry> | null = null;

function isRetryableError(err: unknown): boolean {
  if (err instanceof EarthquakeApiError) {
    if (err.code === API_ERROR_CODE.NETWORK) {
      return true;
    }
    return (
      err.code === API_ERROR_CODE.HTTP_ERROR &&
      err.status !== undefined &&
      TRANSIENT_HTTP_STATUSES.has(err.status)
    );
  }
  return false;
}

function waitWithAbort(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new EarthquakeApiError('Request aborted', API_ERROR_CODE.ABORTED));
      return;
    }
    const timerId = globalThis.setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      globalThis.clearTimeout(timerId);
      reject(new EarthquakeApiError('Request aborted', API_ERROR_CODE.ABORTED));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

async function performHttpFetch(signal: AbortSignal): Promise<CacheEntry> {
  const requestController = new AbortController();
  let timedOut = false;

  const onParentAbort = () => requestController.abort();
  signal.addEventListener('abort', onParentAbort, { once: true });

  const timeoutId = globalThis.setTimeout(() => {
    timedOut = true;
    requestController.abort();
  }, FEED_CONFIG.requestTimeoutMs);

  try {
    const response = await fetch(FEED_CONFIG.endpoint, {
      signal: requestController.signal,
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new EarthquakeApiError(
        `USGS feed returned HTTP ${response.status}`,
        API_ERROR_CODE.HTTP_ERROR,
        response.status,
      );
    }

    const json: unknown = await response.json();
    const { events, generatedAt } = parseUsgsPayload(json);
    const existing = readCachedEarthquakes();

    // Avoid redundant storage serialization when USGS metadata.generated is unchanged
    if (
      existing &&
      existing.generatedAt === generatedAt &&
      existing.events.length === events.length
    ) {
      const refreshed: CacheEntry = {
        events: existing.events,
        generatedAt,
        fetchedAt: Date.now(),
      };
      writeCachedEarthquakes(refreshed);
      return refreshed;
    }

    const entry: CacheEntry = {
      events,
      generatedAt,
      fetchedAt: Date.now(),
    };
    writeCachedEarthquakes(entry);
    return entry;
  } catch (err: unknown) {
    if (err instanceof EarthquakeApiError) {
      throw err;
    }
    if (timedOut) {
      throw new EarthquakeApiError(
        'USGS request timed out',
        API_ERROR_CODE.TIMEOUT,
      );
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new EarthquakeApiError('Request aborted', API_ERROR_CODE.ABORTED);
    }
    const message =
      err instanceof Error ? err.message : 'Failed to reach USGS earthquake feed';
    throw new EarthquakeApiError(message, API_ERROR_CODE.NETWORK);
  } finally {
    globalThis.clearTimeout(timeoutId);
    signal.removeEventListener('abort', onParentAbort);
  }
}

async function fetchWithRetry(signal: AbortSignal): Promise<CacheEntry> {
  try {
    return await performHttpFetch(signal);
  } catch (err: unknown) {
    if (!isRetryableError(err) || signal.aborted) {
      throw err;
    }
    const jitter = Math.floor(Math.random() * 120);
    await waitWithAbort(RETRY_BASE_DELAY_MS + jitter, signal);
    return performHttpFetch(signal);
  }
}

function awaitWithCallerAbort(
  sharedPromise: Promise<CacheEntry>,
  signal?: AbortSignal,
): Promise<CacheEntry> {
  if (!signal) {
    return sharedPromise;
  }
  if (signal.aborted) {
    return Promise.reject(
      new EarthquakeApiError('Request aborted', API_ERROR_CODE.ABORTED),
    );
  }

  return new Promise((resolve, reject) => {
    const onAbort = () => {
      reject(new EarthquakeApiError('Request aborted', API_ERROR_CODE.ABORTED));
    };
    signal.addEventListener('abort', onAbort, { once: true });

    sharedPromise.then(
      (entry) => {
        signal.removeEventListener('abort', onAbort);
        resolve(entry);
      },
      (err: unknown) => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      },
    );
  });
}

export async function fetchEarthquakes(
  options: FetchEarthquakesOptions = {},
): Promise<EarthquakeFeedResult> {
  const { signal, bypassCache = false } = options;

  if (signal?.aborted) {
    throw new EarthquakeApiError('Request aborted', API_ERROR_CODE.ABORTED);
  }

  if (!bypassCache) {
    const cached = readCachedEarthquakes();
    if (cached && Date.now() - cached.fetchedAt < FEED_CONFIG.cacheFreshMs) {
      return {
        ...cached,
        source: FEED_SOURCE.CACHE,
      };
    }
  }

  // Coalesce concurrent requests onto one singleflight network call
  if (!inFlightLiveRequest) {
    const sharedController = new AbortController();
    inFlightLiveRequest = fetchWithRetry(sharedController.signal).finally(() => {
      inFlightLiveRequest = null;
    });
  }

  const entry = await awaitWithCallerAbort(inFlightLiveRequest, signal);
  return {
    ...entry,
    source: FEED_SOURCE.LIVE,
  };
}
