import type { EarthquakeEvent } from '../types/earthquake';

/**
 * Fixed-capacity binary min-heap for O(N log K) top-K selection.
 * Comparator returns negative when `a` has lower priority than `b`
 * (so the smallest item stays at index 0 and is evicted first).
 */
export class MinHeap<T> {
  private readonly heap: T[] = [];
  private readonly compare: (a: T, b: T) => number;

  constructor(compare: (a: T, b: T) => number) {
    this.compare = compare;
  }

  get size(): number {
    return this.heap.length;
  }

  peek(): T | undefined {
    return this.heap[0];
  }

  push(item: T): void {
    this.heap.push(item);
    this.siftUp(this.heap.length - 1);
  }

  replaceTop(item: T): void {
    if (this.heap.length === 0) {
      this.heap.push(item);
      return;
    }
    this.heap[0] = item;
    this.siftDown(0);
  }

  toSortedDesc(): T[] {
    return [...this.heap].sort((a, b) => this.compare(b, a));
  }

  private siftUp(index: number): void {
    let idx = index;
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      const currentItem = this.heap[idx];
      const parentItem = this.heap[parent];
      if (
        currentItem === undefined ||
        parentItem === undefined ||
        this.compare(currentItem, parentItem) >= 0
      ) {
        break;
      }
      this.heap[idx] = parentItem;
      this.heap[parent] = currentItem;
      idx = parent;
    }
  }

  private siftDown(index: number): void {
    let idx = index;
    const len = this.heap.length;

    while (true) {
      const left = idx * 2 + 1;
      const right = left + 1;
      let smallest = idx;

      const smallestItem = this.heap[smallest];
      const leftItem = left < len ? this.heap[left] : undefined;
      if (
        leftItem !== undefined &&
        smallestItem !== undefined &&
        this.compare(leftItem, smallestItem) < 0
      ) {
        smallest = left;
      }

      const updatedSmallest = this.heap[smallest];
      const rightItem = right < len ? this.heap[right] : undefined;
      if (
        rightItem !== undefined &&
        updatedSmallest !== undefined &&
        this.compare(rightItem, updatedSmallest) < 0
      ) {
        smallest = right;
      }

      if (smallest === idx) {
        break;
      }

      const current = this.heap[idx];
      const next = this.heap[smallest];
      if (current === undefined || next === undefined) {
        break;
      }
      this.heap[idx] = next;
      this.heap[smallest] = current;
      idx = smallest;
    }
  }
}

export function selectTopK<T>(
  items: readonly T[],
  k: number,
  compare: (a: T, b: T) => number,
): T[] {
  if (k <= 0 || items.length === 0) {
    return [];
  }

  const heap = new MinHeap<T>(compare);
  for (const item of items) {
    if (heap.size < k) {
      heap.push(item);
    } else {
      const top = heap.peek();
      if (top !== undefined && compare(item, top) > 0) {
        heap.replaceTop(item);
      }
    }
  }

  return heap.toSortedDesc();
}

/**
 * Counts events with `time >= cutoffMs` using O(log N) binary search
 * over a descending time-sorted array.
 */
export function countEventsSince(
  sortedDescEvents: readonly EarthquakeEvent[],
  cutoffMs: number,
): number {
  let low = 0;
  let high = sortedDescEvents.length;

  while (low < high) {
    const mid = (low + high) >>> 1;
    const item = sortedDescEvents[mid];
    if (item && item.time >= cutoffMs) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }

  return low;
}
