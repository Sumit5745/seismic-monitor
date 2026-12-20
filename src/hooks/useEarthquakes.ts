import { useCallback, useEffect, useRef, useState } from 'react';
import {
  EarthquakeApiError,
  fetchEarthquakes,
  readCachedEarthquakes,
} from '../api/usgs';
import { API_ERROR_CODE, FEED_CONFIG, FEED_SOURCE } from '../constants';
import type { EarthquakeEvent, FeedSource } from '../types/earthquake';

export interface UseEarthquakesResult {
  events: EarthquakeEvent[];
  generatedAt: number | null;
  lastUpdated: number | null;
  source: FeedSource | null;
  isLoading: boolean;
  isRefreshing: boolean;
  isStale: boolean;
  error: string | null;
  refresh: () => void;
}

interface FeedState {
  events: EarthquakeEvent[];
  generatedAt: number | null;
  lastUpdated: number | null;
  source: FeedSource | null;
}

function createInitialFeedState(): FeedState {
  const cached = readCachedEarthquakes();
  if (!cached) {
    return {
      events: [],
      generatedAt: null,
      lastUpdated: null,
      source: null,
    };
  }
  return {
    events: cached.events,
    generatedAt: cached.generatedAt,
    lastUpdated: cached.fetchedAt,
    source: FEED_SOURCE.CACHE,
  };
}

export function useEarthquakes(): UseEarthquakesResult {
  const [feed, setFeed] = useState<FeedState>(createInitialFeedState);
  const [isLoading, setIsLoading] = useState<boolean>(
    () => feed.lastUpdated === null,
  );
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const activeControllerRef = useRef<AbortController | null>(null);
  const hasDataRef = useRef<boolean>(feed.lastUpdated !== null);
  const lastUpdatedRef = useRef<number | null>(feed.lastUpdated);

  const executeFetch = useCallback(async (bypassCache: boolean) => {
    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;

    try {
      const result = await fetchEarthquakes({
        signal: controller.signal,
        bypassCache,
      });
      if (controller.signal.aborted) {
        return;
      }
      hasDataRef.current = true;
      lastUpdatedRef.current = result.fetchedAt;
      setFeed({
        events: result.events,
        generatedAt: result.generatedAt,
        lastUpdated: result.fetchedAt,
        source: result.source,
      });
      setError(null);
    } catch (err: unknown) {
      if (
        err instanceof EarthquakeApiError &&
        err.code === API_ERROR_CODE.ABORTED
      ) {
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to fetch live USGS earthquake feed';
      setError(message);
    } finally {
      if (activeControllerRef.current === controller) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    activeControllerRef.current = controller;

    fetchEarthquakes({ signal: controller.signal, bypassCache: false })
      .then((result) => {
        if (controller.signal.aborted) {
          return;
        }
        hasDataRef.current = true;
        lastUpdatedRef.current = result.fetchedAt;
        setFeed({
          events: result.events,
          generatedAt: result.generatedAt,
          lastUpdated: result.fetchedAt,
          source: result.source,
        });
        setError(null);
      })
      .catch((err: unknown) => {
        if (
          err instanceof EarthquakeApiError &&
          err.code === API_ERROR_CODE.ABORTED
        ) {
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to fetch live USGS earthquake feed';
        setError(message);
      })
      .finally(() => {
        if (activeControllerRef.current === controller) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      });

    const triggerPoll = () => {
      if (document.visibilityState === 'hidden') {
        return;
      }
      if (hasDataRef.current) {
        setIsRefreshing(true);
      }
      void executeFetch(true);
    };

    const pollId = window.setInterval(triggerPoll, FEED_CONFIG.pollIntervalMs);

    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') {
        return;
      }
      const ageMs =
        lastUpdatedRef.current !== null
          ? Date.now() - lastUpdatedRef.current
          : Infinity;
      if (ageMs >= FEED_CONFIG.cacheFreshMs) {
        if (hasDataRef.current) {
          setIsRefreshing(true);
        }
        void executeFetch(true);
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.clearInterval(pollId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      activeControllerRef.current?.abort();
    };
  }, [executeFetch]);

  const refresh = useCallback(() => {
    if (hasDataRef.current) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    void executeFetch(true);
  }, [executeFetch]);

  const isStale = feed.lastUpdated !== null && error !== null;

  return {
    events: feed.events,
    generatedAt: feed.generatedAt,
    lastUpdated: feed.lastUpdated,
    source: feed.source,
    isLoading,
    isRefreshing,
    isStale,
    error,
    refresh,
  };
}
