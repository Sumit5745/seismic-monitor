import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EarthquakeEvent } from '../api/types';
import * as usgsApi from '../api/usgs';
import { useEarthquakes } from './useEarthquakes';

function makeEvent(id: string): EarthquakeEvent {
  return {
    id,
    magnitude: 3.4,
    place: '15 km N of Hilo, Hawaii',
    region: 'Hawaii',
    time: 1_700_000_000_000,
    updated: 1_700_000_010_000,
    url: 'https://earthquake.usgs.gov/earthquakes/eventpage/' + id,
    felt: null,
    tsunami: false,
    usgsAlert: null,
    status: 'reviewed',
    significance: 120,
    magType: 'ml',
    longitude: -155.08,
    latitude: 19.72,
    depthKm: 11.4,
  };
}

describe('useEarthquakes', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(usgsApi, 'readCachedEarthquakes').mockReturnValue(null);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('loads live feed on mount and supports manual refresh with stale fallback on failure', async () => {
    const fetchSpy = vi
      .spyOn(usgsApi, 'fetchEarthquakes')
      .mockResolvedValueOnce({
        events: [makeEvent('eq-1')],
        generatedAt: 1_700_000_000_000,
        fetchedAt: Date.now(),
        source: 'live',
      })
      .mockRejectedValueOnce(
        new usgsApi.EarthquakeApiError('Network down', 'NETWORK'),
      );

    const { result } = renderHook(() => useEarthquakes());
    expect(result.current.isLoading).toBe(true);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.events).toHaveLength(1);
    expect(result.current.error).toBeNull();
    expect(result.current.isStale).toBe(false);

    await act(async () => {
      result.current.refresh();
      await Promise.resolve();
    });

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(result.current.events).toHaveLength(1);
    expect(result.current.error).toBe('Network down');
    expect(result.current.isStale).toBe(true);
  });
});
