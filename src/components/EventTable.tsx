import { ArrowDown, ArrowUp, ArrowUpDown, ExternalLink, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { EarthquakeEvent } from '../api/types';
import { UI_LIMITS, type AnomalyReason } from '../lib/constants';
import {
  formatDepth,
  formatEventTimestamp,
  formatMagnitude,
  formatTimeAgo,
} from '../lib/format';
import {
  classifySeverity,
  type EventSort,
  type SortField,
} from '../lib/seismic';
import { ANOMALY_THEME, SEVERITY_THEME } from '../lib/theme';

interface EventTableProps {
  events: EarthquakeEvent[];
  anomalyMap: Record<string, AnomalyReason[]>;
  sort: EventSort;
  focusedEventId: string | null;
  focusTrigger: number;
  onSelectEvent: (eventId: string | null) => void;
  onSortChange: (field: SortField) => void;
  onResetFilters: () => void;
}

function SortIcon({
  field,
  currentSort,
}: {
  field: SortField;
  currentSort: EventSort;
}) {
  if (currentSort.field !== field) {
    return <ArrowUpDown className="h-3 w-3 text-zinc-600" aria-hidden="true" />;
  }
  return currentSort.direction === 'asc' ? (
    <ArrowUp className="h-3 w-3 text-zinc-200" aria-hidden="true" />
  ) : (
    <ArrowDown className="h-3 w-3 text-zinc-200" aria-hidden="true" />
  );
}

export function EventTable({
  events,
  anomalyMap,
  sort,
  focusedEventId,
  focusTrigger,
  onSelectEvent,
  onSortChange,
  onResetFilters,
}: EventTableProps) {
  const [visibleLimit, setVisibleLimit] = useState<number>(UI_LIMITS.tablePageSize);
  const rowRefs = useRef<Map<string, HTMLTableRowElement>>(new Map());

  const focusedIndex = focusedEventId
    ? events.findIndex((item) => item.id === focusedEventId)
    : -1;
  const effectiveLimit =
    focusedIndex >= visibleLimit ? focusedIndex + 5 : visibleLimit;

  const visibleEvents = events.slice(0, effectiveLimit);
  const hasMore = visibleEvents.length < events.length;
  const selectedEvent = focusedEventId
    ? events.find((item) => item.id === focusedEventId) ?? null
    : null;

  useEffect(() => {
    if (!focusedEventId || focusTrigger === 0) {
      return;
    }
    const rowEl = rowRefs.current.get(focusedEventId);
    rowEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [focusedEventId, focusTrigger]);

  const setRowRef = (eventId: string) => (node: HTMLTableRowElement | null) => {
    if (node) {
      rowRefs.current.set(eventId, node);
    } else {
      rowRefs.current.delete(eventId);
    }
  };

  return (
    <section
      aria-label="Recent seismic events"
      className="overflow-hidden rounded-lg border border-zinc-800/90 bg-[#111114]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 px-4 py-3">
        <div>
          <h2 className="text-xs font-semibold tracking-wide text-zinc-200 uppercase">
            Event Feed
          </h2>
          <p className="text-xs text-zinc-500">
            Showing {visibleEvents.length} of {events.length} matching events · click any row to inspect
          </p>
        </div>
      </div>

      {selectedEvent && (
        <div className="animate-fade-in flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-900/70 px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono-num rounded border border-zinc-700 bg-zinc-950 px-2 py-0.5 font-semibold text-zinc-100">
              M {formatMagnitude(selectedEvent.magnitude)}
            </span>
            <span className="font-medium text-zinc-100">{selectedEvent.place}</span>
            <span className="font-mono-num text-zinc-400">
              {selectedEvent.latitude.toFixed(3)}°, {selectedEvent.longitude.toFixed(3)}° ·{' '}
              {formatDepth(selectedEvent.depthKm)} depth · sig {selectedEvent.significance}
              {selectedEvent.felt !== null ? ` · ${selectedEvent.felt} felt` : ''}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {selectedEvent.url && (
              <a
                href={selectedEvent.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-sky-400 hover:text-sky-300"
              >
                Open USGS report
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
            <button
              type="button"
              onClick={() => onSelectEvent(null)}
              aria-label="Close event inspector"
              className="cursor-pointer rounded p-1 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {visibleEvents.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <p className="text-sm font-medium text-zinc-200">
            No earthquakes match the active filters
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Lower the magnitude threshold, clear the anomaly filter, or adjust your region search.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-4 cursor-pointer rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-600"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-800/80 bg-[#0c0c0e] text-[11px] font-medium tracking-wide text-zinc-500 uppercase">
                  <th className="w-24 px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => onSortChange('magnitude')}
                      className="inline-flex cursor-pointer items-center gap-1.5 hover:text-zinc-200"
                    >
                      Mag
                      <SortIcon field="magnitude" currentSort={sort} />
                    </button>
                  </th>
                  <th className="px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => onSortChange('place')}
                      className="inline-flex cursor-pointer items-center gap-1.5 hover:text-zinc-200"
                    >
                      Location
                      <SortIcon field="place" currentSort={sort} />
                    </button>
                  </th>
                  <th className="w-28 px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => onSortChange('depth')}
                      className="inline-flex cursor-pointer items-center justify-end gap-1.5 hover:text-zinc-200"
                    >
                      Depth
                      <SortIcon field="depth" currentSort={sort} />
                    </button>
                  </th>
                  <th className="w-44 px-4 py-2.5">Flags</th>
                  <th className="w-40 px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => onSortChange('time')}
                      className="inline-flex cursor-pointer items-center justify-end gap-1.5 hover:text-zinc-200"
                    >
                      Time
                      <SortIcon field="time" currentSort={sort} />
                    </button>
                  </th>
                  <th className="w-20 px-4 py-2.5 text-right">USGS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {visibleEvents.map((event) => {
                  const severity = classifySeverity(event.magnitude);
                  const severityTheme = SEVERITY_THEME[severity];
                  const reasons = anomalyMap[event.id] ?? [];
                  const isUnusual = reasons.length > 0;
                  const isCritical =
                    reasons.includes('tsunami') || severity === 'major';
                  const isFocused = focusedEventId === event.id;

                  let rowClass =
                    'scroll-mt-20 cursor-pointer transition-colors duration-150 hover:bg-zinc-900/70';
                  if (isFocused) {
                    rowClass =
                      'scroll-mt-20 cursor-pointer bg-zinc-800/75 ring-1 ring-inset ring-sky-500/50 transition-colors duration-150';
                  } else if (isCritical) {
                    rowClass =
                      'scroll-mt-20 cursor-pointer border-l-2 border-l-rose-500 bg-rose-950/15 transition-colors duration-150 hover:bg-rose-950/25';
                  } else if (isUnusual) {
                    rowClass =
                      'scroll-mt-20 cursor-pointer border-l-2 border-l-orange-500 bg-orange-950/10 transition-colors duration-150 hover:bg-orange-950/20';
                  }

                  return (
                    <tr
                      key={event.id}
                      ref={setRowRef(event.id)}
                      onClick={() =>
                        onSelectEvent(isFocused ? null : event.id)
                      }
                      className={rowClass}
                    >
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span
                          className={`font-mono-num inline-flex min-w-[3.5rem] items-center justify-center gap-1.5 rounded border px-2 py-0.5 text-xs font-semibold ${severityTheme.pillClass}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${severityTheme.dotClass}`}
                            aria-hidden="true"
                          />
                          {formatMagnitude(event.magnitude)}
                        </span>
                      </td>
                      <td className="max-w-xs px-4 py-2.5">
                        <div className="truncate text-xs font-medium text-zinc-100">
                          {event.place}
                        </div>
                        <div className="font-mono-num text-[11px] text-zinc-500">
                          {event.region} · {event.latitude.toFixed(2)},{' '}
                          {event.longitude.toFixed(2)}
                        </div>
                      </td>
                      <td className="font-mono-num px-4 py-2.5 text-right text-xs whitespace-nowrap text-zinc-300">
                        {formatDepth(event.depthKm)}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        {reasons.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {reasons.map((reason) => {
                              const badge = ANOMALY_THEME[reason];
                              return (
                                <span
                                  key={reason}
                                  className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${badge.badgeClass}`}
                                >
                                  {badge.label}
                                </span>
                              );
                            })}
                          </div>
                        ) : (
                          <span className="text-xs text-zinc-600">—</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <div className="font-mono-num text-xs text-zinc-200">
                          {formatTimeAgo(event.time)}
                        </div>
                        <div className="font-mono-num text-[11px] text-zinc-500">
                          {formatEventTimestamp(event.time)}
                        </div>
                      </td>
                      <td
                        className="px-4 py-2.5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {event.url ? (
                          <a
                            href={event.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open USGS event ${event.id}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 hover:text-zinc-100"
                          >
                            USGS
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="text-xs text-zinc-700">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {hasMore && (
            <div className="flex items-center justify-between border-t border-zinc-800/80 bg-[#0c0c0e] px-4 py-2.5 text-xs">
              <span className="text-zinc-500">
                {events.length - visibleEvents.length} remaining events
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setVisibleLimit((prev) => prev + UI_LIMITS.tablePageSize)
                  }
                  className="cursor-pointer rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-medium text-zinc-200 transition hover:border-zinc-700"
                >
                  Show{' '}
                  {Math.min(
                    UI_LIMITS.tablePageSize,
                    events.length - visibleEvents.length,
                  )}{' '}
                  more
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleLimit(events.length)}
                  className="cursor-pointer rounded px-2 py-1 text-zinc-400 transition hover:text-zinc-200"
                >
                  Show all
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
