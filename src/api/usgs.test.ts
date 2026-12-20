import { describe, expect, it } from 'vitest';
import { EarthquakeApiError, parseUsgsPayload } from './usgs';

describe('parseUsgsPayload', () => {
  it('parses valid GeoJSON features and sorts newest first', () => {
    const payload = {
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

    const result = parseUsgsPayload(payload);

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
