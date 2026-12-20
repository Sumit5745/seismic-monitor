import { describe, expect, it } from 'vitest';
import type { EarthquakeEvent } from '../types/earthquake';
import {
  extractRegion,
  formatDepth,
  formatMagnitude,
  formatTimeAgo,
} from './format';
import {
  aggregateRegions,
  buildHourlyTimeline,
  buildMagnitudeBuckets,
  buildPageItems,
  classifySeverity,
  deriveAlertSummary,
  detectAnomalies,
  filterAndSortEvents,
  getPaginationRange,
  haversineDistanceKm,
} from './seismic';

function makeEvent(overrides: Partial<EarthquakeEvent> = {}): EarthquakeEvent {
  return {
    id: 'eq-default',
    magnitude: 2.1,
    place: '12 km NW of Cobb, CA',
    region: 'California',
    time: 1_700_000_000_000,
    updated: 1_700_000_010_000,
    url: 'https://earthquake.usgs.gov/earthquakes/eventpage/eq-default',
    felt: null,
    tsunami: false,
    usgsAlert: null,
    status: 'automatic',
    significance: 50,
    magType: 'ml',
    longitude: -122.75,
    latitude: 38.82,
    depthKm: 4.5,
    ...overrides,
  };
}

describe('classifySeverity', () => {
  it('maps magnitude ranges to expected severity bands', () => {
    expect(classifySeverity(null)).toBe('minor');
    expect(classifySeverity(1.8)).toBe('minor');
    expect(classifySeverity(3.2)).toBe('light');
    expect(classifySeverity(4.7)).toBe('moderate');
    expect(classifySeverity(5.4)).toBe('strong');
    expect(classifySeverity(6.5)).toBe('major');
  });
});

describe('format helpers', () => {
  it('normalizes US state abbreviations and international places', () => {
    expect(extractRegion('11 km WNW of Cobb, CA')).toBe('California');
    expect(extractRegion('49 km NW of Ninilchik, Alaska')).toBe('Alaska');
    expect(extractRegion('82 km SE of Sarangani, Philippines')).toBe('Philippines');
    expect(extractRegion('15 km SE of Tijuana, MX')).toBe('Mexico');
    expect(extractRegion('South Sandwich Islands region')).toBe(
      'South Sandwich Islands region',
    );
  });

  it('formats magnitudes, depths, and relative ages deterministically', () => {
    const base = 1_700_000_000_000;
    expect(formatMagnitude(null)).toBe('—');
    expect(formatMagnitude(4.26)).toBe('4.3');
    expect(formatDepth(3.46)).toBe('3.5 km');
    expect(formatDepth(48.7)).toBe('49 km');
    expect(formatTimeAgo(base - 3_000, base)).toBe('just now');
    expect(formatTimeAgo(base - 15 * 60_000, base)).toBe('15m ago');
    expect(formatTimeAgo(base - 125 * 60_000, base)).toBe('2h 5m ago');
  });
});

describe('detectAnomalies', () => {
  it('flags strong (M5.0+), shallow (<=10km with M4.0+), and tsunami events', () => {
    const strongShallow = makeEvent({
      id: 'strong-shallow',
      magnitude: 5.3,
      depthKm: 8.2,
    });
    const tsunamiEvent = makeEvent({
      id: 'tsunami-hit',
      magnitude: 6.4,
      depthKm: 25,
      tsunami: true,
    });
    const routine = makeEvent({
      id: 'routine',
      magnitude: 1.9,
      depthKm: 6.0,
    });

    const result = detectAnomalies([routine, strongShallow, tsunamiEvent]);

    expect(result.anomalyMap['routine']).toBeUndefined();
    expect(result.anomalyMap['strong-shallow']).toEqual(['strong', 'shallow']);
    expect(result.anomalyMap['tsunami-hit']).toEqual(['tsunami', 'strong']);
    expect(result.unusualEvents[0]?.event.id).toBe('tsunami-hit');
    expect(result.reasonCounts).toEqual({
      tsunami: 1,
      strong: 2,
      shallow: 1,
      cluster: 0,
    });
  });

  it('detects spatial-temporal clusters of 5+ events with M2.5+ peak within 50 km and 6h', () => {
    const t0 = 1_700_000_000_000;
    const swarm = [
      makeEvent({ id: 's1', magnitude: 2.8, latitude: 38.80, longitude: -122.80, time: t0 }),
      makeEvent({ id: 's2', magnitude: 2.1, latitude: 38.82, longitude: -122.81, time: t0 - 30 * 60_000 }),
      makeEvent({ id: 's3', magnitude: 1.9, latitude: 38.84, longitude: -122.79, time: t0 - 60 * 60_000 }),
      makeEvent({ id: 's4', magnitude: 2.4, latitude: 38.81, longitude: -122.83, time: t0 - 90 * 60_000 }),
      makeEvent({ id: 's5', magnitude: 1.8, latitude: 38.83, longitude: -122.82, time: t0 - 110 * 60_000 }),
    ];
    const distant = makeEvent({
      id: 'far',
      latitude: 61.0,
      longitude: -150.0,
      region: 'Alaska',
      time: t0,
    });

    const result = detectAnomalies([...swarm, distant]);

    expect(result.clusters).toHaveLength(1);
    expect(result.clusters[0]?.count).toBe(5);
    expect(result.reasonCounts.cluster).toBe(5);
    expect(result.anomalyMap['s1']).toContain('cluster');
    expect(result.anomalyMap['far']).toBeUndefined();
  });

  it('ignores routine sub-M2.5 micro-quake swarms', () => {
    const t0 = 1_700_000_000_000;
    const microSwarm = Array.from({ length: 6 }, (_, idx) =>
      makeEvent({
        id: `micro-${idx}`,
        magnitude: 1.4,
        latitude: 38.8 + idx * 0.005,
        longitude: -122.8,
        time: t0 - idx * 15 * 60_000,
      }),
    );

    const result = detectAnomalies(microSwarm);
    expect(result.clusters).toHaveLength(0);
  });

  it('does not group events spaced more than 6 hours apart into a cluster', () => {
    const t0 = 1_700_000_000_000;
    const spreadOut = [
      makeEvent({ id: 'd1', time: t0 }),
      makeEvent({ id: 'd2', time: t0 - 7 * 3_600_000 }),
      makeEvent({ id: 'd3', time: t0 - 14 * 3_600_000 }),
      makeEvent({ id: 'd4', time: t0 - 21 * 3_600_000 }),
    ];

    const result = detectAnomalies(spreadOut);
    expect(result.clusters).toHaveLength(0);
  });

  it('clusters swarms crossing the +/-180 antimeridian via grid wrap-around', () => {
    const t0 = 1_700_000_000_000;
    const crossDateline = [
      makeEvent({ id: 'dl1', magnitude: 3.1, latitude: -20.0, longitude: 179.92, region: 'Fiji', time: t0 }),
      makeEvent({ id: 'dl2', magnitude: 2.3, latitude: -20.05, longitude: -179.93, region: 'Fiji', time: t0 - 10 * 60_000 }),
      makeEvent({ id: 'dl3', magnitude: 2.0, latitude: -19.98, longitude: 179.95, region: 'Fiji', time: t0 - 20 * 60_000 }),
      makeEvent({ id: 'dl4', magnitude: 2.4, latitude: -20.02, longitude: -179.96, region: 'Fiji', time: t0 - 30 * 60_000 }),
      makeEvent({ id: 'dl5', magnitude: 2.1, latitude: -20.01, longitude: 179.94, region: 'Fiji', time: t0 - 40 * 60_000 }),
    ];

    const result = detectAnomalies(crossDateline);
    expect(result.clusters).toHaveLength(1);
    expect(result.clusters[0]?.count).toBe(5);
  });

  it('computes accurate great-circle distance', () => {
    const dist = haversineDistanceKm(37.7749, -122.4194, 34.0522, -118.2437);
    expect(dist).toBeGreaterThan(540);
    expect(dist).toBeLessThan(570);
  });
});

describe('deriveAlertSummary', () => {
  it('returns critical when a tsunami flag is present', () => {
    const events = [makeEvent({ id: 't1', magnitude: 5.8, tsunami: true })];
    const analysis = detectAnomalies(events);
    const summary = deriveAlertSummary(events, analysis);

    expect(summary.level).toBe('critical');
    expect(summary.activeCard.level).toBe('critical');
    expect(summary.allCards).toHaveLength(4);
  });

  it('escalates to warning for M5.0+ without tsunami or major threshold', () => {
    const events = [makeEvent({ id: 'w1', magnitude: 5.2, depthKm: 32 })];
    const analysis = detectAnomalies(events);
    const summary = deriveAlertSummary(events, analysis);

    expect(summary.level).toBe('warning');
  });

  it('returns watch for shallow M4.0-4.9 activity and normal for quiet feeds', () => {
    const shallowMod = [makeEvent({ id: 'sh1', magnitude: 4.3, depthKm: 7 })];
    const watchSummary = deriveAlertSummary(shallowMod, detectAnomalies(shallowMod));
    expect(watchSummary.level).toBe('watch');

    const quiet = [makeEvent({ id: 'q1', magnitude: 1.5, depthKm: 12 })];
    const normalSummary = deriveAlertSummary(quiet, detectAnomalies(quiet));
    expect(normalSummary.level).toBe('normal');
  });
});

describe('aggregations, timeline, filtering, and sorting', () => {
  it('buckets magnitudes with severity tags and unusual counts', () => {
    const events = [
      makeEvent({ id: 'b1', magnitude: 0.8 }),
      makeEvent({ id: 'b2', magnitude: 2.4 }),
      makeEvent({ id: 'b3', magnitude: 4.5, depthKm: 6 }),
      makeEvent({ id: 'b4', magnitude: 5.6, depthKm: 30 }),
    ];
    const { anomalyMap } = detectAnomalies(events);
    const buckets = buildMagnitudeBuckets(events, anomalyMap);

    expect(buckets.find((b) => b.range === '<1.0')?.count).toBe(1);
    expect(buckets.find((b) => b.range === '4.0-4.9')?.severity).toBe('moderate');
    expect(buckets.find((b) => b.range === '4.0-4.9')?.unusualCount).toBe(1);
    expect(buckets.find((b) => b.range === '5.0+')?.unusualCount).toBe(1);
  });

  it('builds a 24-hour hourly timeline with counts and peak magnitude', () => {
    const nowMs = Math.floor(1_700_000_000_000 / 3_600_000) * 3_600_000 + 30 * 60_000;
    const events = [
      makeEvent({ id: 'h1', magnitude: 2.3, time: nowMs - 10 * 60_000 }),
      makeEvent({ id: 'h2', magnitude: 5.1, depthKm: 25, time: nowMs - 20 * 60_000 }),
      makeEvent({ id: 'h3', magnitude: 1.4, time: nowMs - 3 * 3_600_000 }),
    ];
    const { anomalyMap } = detectAnomalies(events);
    const timeline = buildHourlyTimeline(events, anomalyMap, nowMs);

    expect(timeline).toHaveLength(24);
    expect(timeline[23]?.count).toBe(2);
    expect(timeline[23]?.unusualCount).toBe(1);
    expect(timeline[23]?.maxMagnitude).toBe(5.1);
    expect(timeline[20]?.count).toBe(1);
  });

  it('aggregates regions sorted by frequency', () => {
    const events = [
      makeEvent({ id: 'r1', region: 'California', magnitude: 2.0 }),
      makeEvent({ id: 'r2', region: 'California', magnitude: 3.1 }),
      makeEvent({ id: 'r3', region: 'Alaska', magnitude: 4.2 }),
    ];
    const regions = aggregateRegions(events);

    expect(regions[0]?.region).toBe('California');
    expect(regions[0]?.count).toBe(2);
    expect(regions[0]?.maxMagnitude).toBe(3.1);
    expect(regions[1]?.region).toBe('Alaska');
  });

  it('filters by magnitude, region query, specific anomaly reason, and sorts', () => {
    const events = [
      makeEvent({ id: 'f1', magnitude: 1.9, region: 'California', place: 'Cobb, CA', depthKm: 4, time: 100 }),
      makeEvent({ id: 'f2', magnitude: 4.4, depthKm: 5, region: 'Japan', place: 'Honshu, Japan', time: 200 }),
      makeEvent({ id: 'f3', magnitude: 5.1, depthKm: 30, region: 'Chile', place: 'Coquimbo, Chile', time: 300 }),
    ];
    const { anomalyMap } = detectAnomalies(events);

    const shallowJapan = filterAndSortEvents(
      events,
      { minMagnitude: 4.0, regionQuery: 'japan', anomalyFilter: 'shallow' },
      { field: 'magnitude', direction: 'desc' },
      anomalyMap,
    );
    expect(shallowJapan.map((e) => e.id)).toEqual(['f2']);

    const anyUnusual = filterAndSortEvents(
      events,
      { minMagnitude: 0, regionQuery: '', anomalyFilter: 'any' },
      { field: 'depth', direction: 'desc' },
      anomalyMap,
    );
    expect(anyUnusual.map((e) => e.id)).toEqual(['f3', 'f2']);

    const sortedByPlace = filterAndSortEvents(
      events,
      { minMagnitude: 0, regionQuery: '', anomalyFilter: 'all' },
      { field: 'place', direction: 'asc' },
      anomalyMap,
    );
    expect(sortedByPlace.map((e) => e.id)).toEqual(['f1', 'f3', 'f2']);
  });
});

describe('pagination helpers', () => {
  it('clamps page indices and computes visible slice bounds', () => {
    expect(getPaginationRange(42, 2, 15)).toEqual({
      totalPages: 3,
      safePage: 2,
      startIndex: 15,
      endIndex: 30,
    });
    expect(getPaginationRange(42, 99, 15)).toEqual({
      totalPages: 3,
      safePage: 3,
      startIndex: 30,
      endIndex: 42,
    });
    expect(getPaginationRange(0, 1, 15)).toEqual({
      totalPages: 1,
      safePage: 1,
      startIndex: 0,
      endIndex: 0,
    });
  });

  it('builds compact page lists with ellipses for large page counts', () => {
    expect(buildPageItems(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(buildPageItems(6, 12)).toEqual([1, 'ellipsis', 5, 6, 7, 'ellipsis', 12]);
    expect(buildPageItems(2, 10)).toEqual([1, 2, 3, 'ellipsis', 10]);
  });
});
