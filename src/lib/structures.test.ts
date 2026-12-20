import { describe, expect, it } from 'vitest';
import type { EarthquakeEvent } from '../types/earthquake';
import { countEventsSince, MinHeap, selectTopK } from './structures';

function makeEventWithTime(id: string, time: number): EarthquakeEvent {
  return {
    id,
    magnitude: 2.0,
    place: 'Test location',
    region: 'Test',
    time,
    updated: time,
    url: '',
    felt: null,
    tsunami: false,
    usgsAlert: null,
    status: 'reviewed',
    significance: 50,
    magType: 'ml',
    longitude: 0,
    latitude: 0,
    depthKm: 10,
  };
}

describe('MinHeap and selectTopK', () => {
  it('selects top K items in descending order using O(N log K) heap', () => {
    const numbers = [14, 3, 29, 7, 42, 19, 8, 35];
    const top3 = selectTopK(numbers, 3, (a, b) => a - b);

    expect(top3).toEqual([42, 35, 29]);
    expect(selectTopK(numbers, 0, (a, b) => a - b)).toEqual([]);
    expect(selectTopK([], 3, (a, b) => a - b)).toEqual([]);
  });

  it('maintains heap invariant across insertions and root replacements', () => {
    const heap = new MinHeap<number>((a, b) => a - b);
    for (const n of [10, 4, 15, 2, 8]) {
      heap.push(n);
    }
    expect(heap.peek()).toBe(2);
    heap.replaceTop(12);
    expect(heap.peek()).toBe(4);
    expect(heap.toSortedDesc()).toEqual([15, 12, 10, 8, 4]);
  });
});

describe('countEventsSince', () => {
  it('counts events at or after cutoff in descending time-sorted arrays via binary search', () => {
    const base = 1_700_000_000_000;
    const events = [
      makeEventWithTime('1', base),
      makeEventWithTime('2', base - 10 * 60_000),
      makeEventWithTime('3', base - 60 * 60_000),
      makeEventWithTime('4', base - 90 * 60_000),
      makeEventWithTime('5', base - 180 * 60_000),
    ];

    expect(countEventsSince(events, base - 60 * 60_000)).toBe(3);
    expect(countEventsSince(events, base + 1)).toBe(0);
    expect(countEventsSince(events, base - 500 * 60_000)).toBe(5);
    expect(countEventsSince([], base)).toBe(0);
  });
});
