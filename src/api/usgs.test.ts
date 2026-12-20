import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FEED_CONFIG } from '../constants';
import {
  EarthquakeApiError,
  fetchEarthquakes,
  parseUsgsPayload,
} from './usgs';

const SAMPLE_GEOJSON = {
  type: 'FeatureCollection',
  metadata: { generated: 1_700_000_500_000 },
  features: [
    {
      type: 'Feature',
      id: 'older',
      properties: {
        mag: 2.4,
        place: '10 km E of Ridgecrest, CA',
        time: 1_700_000_000_000,
        updated: 1_700_000_010_000,
        url: 'https://earthquake.usgs.gov/earthquakes/eventpage/older',
        felt: 3,
        alert: null,
        status: 'reviewed',
        tsunami: 0,
        sig: 90,
        magType: 'ml',
      },
      geometry: {
        type: 'Point',
        coordinates: [-117.6, 35.6, 7.5],
      },
    },
    {
      type: 'Feature',
      id: 'newer',
      properties: {
        mag: 5.1,
        place: '30 km S of Kodiak, Alaska',
        time: 1_700_000_200_000,
        updated: 1_700_000_250_000,
        url: 'https://earthquake.usgs.gov/earthquakes/eventpage/newer',
        felt: null,
        alert: 'green',
        status: 'automatic',
        tsunami: 1,
        sig: 400,
        magType: 'mww',
      },
      geometry: {
        type: 'Point',
        coordinates: [-152.4, 57.5, 18.2],
      },
    },
  ],
};

describe('parseUsgsPayload', () => {
  it('parses valid GeoJSON features and sorts newest first', () => {
    const result = parseUsgsPayload(SAMPLE_GEOJSON);

    expect(result.generatedAt).toBe(1_700_000_500_000);
    expect(result.events).toHaveLength(2);
    expect(result.events[0]?.id).toBe('newer');
    expect(result.events[0]?.tsunami).toBe(true);
    expect(result.events[1]?.region).toBe('California');
  });

  it('rejects non-FeatureCollection payloads with EarthquakeApiError', () => {
    expect(() => parseUsgsPayload({ type: 'Point' })).toThrowError(
      EarthquakeApiError,
    );
  });
});

describe('fetchEarthquakes', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches live feed and serves fresh cached responses on subsequent calls', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(SAMPLE_GEOJSON), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const live = await fetchEarthquakes({ bypassCache: true });
    expect(live.source).toBe('live');
    expect(live.events).toHaveLength(2);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const cached = await fetchEarthquakes();
    expect(cached.source).toBe('cache');
    expect(cached.events).toHaveLength(2);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem(FEED_CONFIG.cacheKey)).not.toBeNull();
  });

  it('coalesces concurrent live requests via singleflight deduplication', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(SAMPLE_GEOJSON), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const [first, second] = await Promise.all([
      fetchEarthquakes({ bypassCache: true }),
      fetchEarthquakes({ bypassCache: true }),
    ]);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(first.events).toHaveLength(2);
    expect(second.events).toHaveLength(2);
  });

  it('retries once on transient 503 error and succeeds when upstream recovers', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('Busy', { status: 503 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify(SAMPLE_GEOJSON), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

    const result = await fetchEarthquakes({ bypassCache: true });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(result.source).toBe('live');
    expect(result.events).toHaveLength(2);
  });

  it('throws typed HTTP_ERROR on non-retryable 404 responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('Not Found', { status: 404 }),
    );

    await expect(fetchEarthquakes({ bypassCache: true })).rejects.toMatchObject({
      name: 'EarthquakeApiError',
      code: 'HTTP_ERROR',
      status: 404,
    });
  });

  it('throws ABORTED immediately when passed an already-aborted signal', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(
      fetchEarthquakes({ signal: controller.signal, bypassCache: true }),
    ).rejects.toMatchObject({
      name: 'EarthquakeApiError',
      code: 'ABORTED',
    });
  });
});
