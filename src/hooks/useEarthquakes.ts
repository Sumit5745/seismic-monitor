import { useCallback, useEffect, useRef, useState } from 'react';
import type { EarthquakeEvent } from '../api/types';
import {
  EarthquakeApiError,
  fetchEarthquakes,
  readCachedEarthquakes,
} from '../api/usgs';
import { FEED_CONFIG } from '../lib/constants';

export interface UseEarthquakesResult {
  events: EarthquakeEvent[];
  generatedAt: number | null;
  lastUpdated: number | null;
  source: 'live' | 'cache' | null;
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
  source: 'live' | 'cache' | null;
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
    source: 'cache',
  };
}

export function useEarthquakes(): UseEarthquakesResult {
  const [feed, setFeed] = useState<FeedState>(createInitialFeedState);
  const [isLoading, setIsLoading] = useState<boolean>(
    () => feed.lastUpdated === null,
  );
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const activeControllerRef = useRef<AbortController | null>(null);
  const hasDataRef = useRef<boolean>(feed.lastUpdated !== null);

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
      setFeed({
        events: result.events,
        generatedAt: result.generatedAt,
        lastUpdated: result.fetchedAt,
        source: result.source,
      });
      setError(null);
      setNowMs(Date.now());
    } catch (err: unknown) {
      if (err instanceof EarthquakeApiError && err.code === 'ABORTED') {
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
    const initialKickoff = window.setTimeout(() => {
      void executeFetch(false);
    }, 0);

    const pollId = window.setInterval(() => {
      if (hasDataRef.current) {
        setIsRefreshing(true);
      }
      void executeFetch(true);
    }, FEED_CONFIG.pollIntervalMs);

    const clockId = window.setInterval(() => {
      setNowMs(Date.now());
    }, FEED_CONFIG.clockTickMs);

    return () => {
      window.clearTimeout(initialKickoff);
      window.clearInterval(pollId);
      window.clearInterval(clockId);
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

  const isStale =
    feed.lastUpdated !== null &&
    (nowMs - feed.lastUpdated > FEED_CONFIG.staleThresholdMs || error !== null);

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
