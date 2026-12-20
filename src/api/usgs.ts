import { API_ERROR_CODE, FEED_CONFIG, FEED_SOURCE } from '../constants';
import type { EarthquakeFeedResult } from '../types/earthquake';
import { readCachedEarthquakes, writeCachedEarthquakes } from './cache';
import { EarthquakeApiError } from './errors';
import { parseUsgsPayload } from './mapper';

export { readCachedEarthquakes } from './cache';
export { EarthquakeApiError } from './errors';
export { parseUsgsPayload } from './mapper';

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
        source: FEED_SOURCE.CACHE,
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
      throw new EarthquakeApiError('Request aborted', API_ERROR_CODE.ABORTED);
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
        API_ERROR_CODE.HTTP_ERROR,
        response.status,
      );
    }

    const json: unknown = await response.json();
    const { events, generatedAt } = parseUsgsPayload(json);
    const entry = {
      events,
      generatedAt,
      fetchedAt: Date.now(),
    };
    writeCachedEarthquakes(entry);

    return {
      ...entry,
      source: FEED_SOURCE.LIVE,
    };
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
    if (signal) {
      signal.removeEventListener('abort', onParentAbort);
    }
  }
}
