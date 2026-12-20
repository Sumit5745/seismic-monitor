import { useCallback, useEffect, useRef, useState } from 'react';
import type { EarthquakeEvent } from '../api/types';
import {
  EarthquakeApiError,
  fetchEarthquakes,
  readCachedEarthquakes,
} from '../api/usgs';

const POLL_INTERVAL_MS = 60_000;
const STALE_THRESHOLD_MS = 90_000;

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

export function useEarthquakes(): UseEarthquakesResult {
  const initialCache = readCachedEarthquakes();

  const [events, setEvents] = useState<EarthquakeEvent[]>(
    () => initialCache?.events ?? [],
  );
  const [generatedAt, setGeneratedAt] = useState<number | null>(
    () => initialCache?.generatedAt ?? null,
  );
  const [lastUpdated, setLastUpdated] = useState<number | null>(
    () => initialCache?.fetchedAt ?? null,
  );
  const [source, setSource] = useState<'live' | 'cache' | null>(() =>
    initialCache ? 'cache' : null,
  );
  const [isLoading, setIsLoading] = useState<boolean>(() => !initialCache);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const activeControllerRef = useRef<AbortController | null>(null);
  const hasDataRef = useRef<boolean>(Boolean(initialCache));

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
      setEvents(result.events);
      setGeneratedAt(result.generatedAt);
      setLastUpdated(result.fetchedAt);
      setSource(result.source);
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
    }, POLL_INTERVAL_MS);

    const clockId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 15_000);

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
    lastUpdated !== null &&
    (nowMs - lastUpdated > STALE_THRESHOLD_MS || error !== null);

  return {
    events,
    generatedAt,
    lastUpdated,
    source,
    isLoading,
    isRefreshing,
    isStale,
    error,
    refresh,
  };
}
