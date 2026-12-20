import { ArrowDown, ArrowUp, ArrowUpDown, ExternalLink } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ANOMALY_THEME, SEVERITY_THEME } from '../config/theme';
import {
  ANOMALY_REASON,
  SEVERITY_LEVEL,
  SORT_DIRECTION,
  SORT_FIELD,
  UI_LIMITS,
} from '../constants';
import { classifySeverity } from '../lib/anomalies';
import {
  formatDepth,
  formatEventTimestamp,
  formatMagnitude,
  formatTimeAgo,
} from '../lib/format';
import { getPaginationRange } from '../lib/queries';
import type {
  AnomalyReason,
  EarthquakeEvent,
  EventSort,
  SortField,
} from '../types/earthquake';
import { EventInspector } from './table/EventInspector';
import { TablePagination } from './table/TablePagination';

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

function getAriaSort(
  field: SortField,
  sort: EventSort,
): 'ascending' | 'descending' | 'none' {
  if (sort.field !== field) {
    return 'none';
  }
  return sort.direction === SORT_DIRECTION.ASC ? 'ascending' : 'descending';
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
  return currentSort.direction === SORT_DIRECTION.ASC ? (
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
  const [pageSize, setPageSize] = useState<number>(UI_LIMITS.defaultPageSize);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const rowRefs = useRef<Map<string, HTMLTableRowElement>>(new Map());

  const { totalPages, safePage, startIndex, endIndex } = getPaginationRange(
    events.length,
    currentPage,
    pageSize,
  );
  const visibleEvents = events.slice(startIndex, endIndex);
  const selectedEvent = focusedEventId
    ? events.find((item) => item.id === focusedEventId) ?? null
    : null;

  useEffect(() => {
    if (!focusedEventId || focusTrigger === 0) {
      return;
    }
    const index = events.findIndex((item) => item.id === focusedEventId);
    if (index === -1) {
      return;
    }
    const targetPage = Math.floor(index / pageSize) + 1;
    const scrollId = window.setTimeout(() => {
      setCurrentPage(targetPage);
      window.requestAnimationFrame(() => {
        rowRefs.current
          .get(focusedEventId)
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }, 0);

    return () => window.clearTimeout(scrollId);
  }, [focusedEventId, focusTrigger, events, pageSize]);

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
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 px-4 py-3">
        <div>
          <h2 className="text-xs font-semibold tracking-wide text-zinc-200 uppercase">
            Event Feed
          </h2>
          <p className="font-mono-num text-xs text-zinc-500">
            {events.length > 0
              ? `Showing ${startIndex + 1}–${endIndex} of ${events.length} events · click or press Enter on any row`
              : '0 matching events'}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <label htmlFor="table-page-size" className="text-zinc-500">
            Rows
          </label>
          <select
            id="table-page-size"
            value={pageSize}
            onChange={(e) => {
              const nextSize = Number(e.target.value);
              if (Number.isFinite(nextSize) && nextSize > 0) {
                setPageSize(nextSize);
                setCurrentPage(1);
              }
            }}
            className="h-7 cursor-pointer rounded border border-zinc-800 bg-[#09090b] px-2 font-mono-num text-xs text-zinc-200 focus:border-zinc-600 focus:outline-none"
          >
            {UI_LIMITS.pageSizeOptions.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
      </div>

      {selectedEvent && (
        <EventInspector
          event={selectedEvent}
          onClose={() => onSelectEvent(null)}
        />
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
                  <th
                    scope="col"
                    aria-sort={getAriaSort(SORT_FIELD.MAGNITUDE, sort)}
                    className="w-24 px-4 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentPage(1);
                        onSortChange(SORT_FIELD.MAGNITUDE);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 hover:text-zinc-200"
                    >
                      Mag
                      <SortIcon field={SORT_FIELD.MAGNITUDE} currentSort={sort} />
                    </button>
                  </th>
                  <th
                    scope="col"
                    aria-sort={getAriaSort(SORT_FIELD.PLACE, sort)}
                    className="px-4 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentPage(1);
                        onSortChange(SORT_FIELD.PLACE);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 hover:text-zinc-200"
                    >
                      Location
                      <SortIcon field={SORT_FIELD.PLACE} currentSort={sort} />
                    </button>
                  </th>
                  <th
                    scope="col"
                    aria-sort={getAriaSort(SORT_FIELD.DEPTH, sort)}
                    className="w-28 px-4 py-2.5 text-right"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentPage(1);
                        onSortChange(SORT_FIELD.DEPTH);
                      }}
                      className="inline-flex cursor-pointer items-center justify-end gap-1.5 hover:text-zinc-200"
                    >
                      Depth
                      <SortIcon field={SORT_FIELD.DEPTH} currentSort={sort} />
                    </button>
                  </th>
                  <th scope="col" className="w-44 px-4 py-2.5">
                    Flags
                  </th>
                  <th
                    scope="col"
                    aria-sort={getAriaSort(SORT_FIELD.TIME, sort)}
                    className="w-40 px-4 py-2.5 text-right"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentPage(1);
                        onSortChange(SORT_FIELD.TIME);
                      }}
                      className="inline-flex cursor-pointer items-center justify-end gap-1.5 hover:text-zinc-200"
                    >
                      Time
                      <SortIcon field={SORT_FIELD.TIME} currentSort={sort} />
                    </button>
                  </th>
                  <th scope="col" className="w-20 px-4 py-2.5 text-right">
                    USGS
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {visibleEvents.map((event) => {
                  const severity = classifySeverity(event.magnitude);
                  const severityTheme = SEVERITY_THEME[severity];
                  const reasons = anomalyMap[event.id] ?? [];
                  const isUnusual = reasons.length > 0;
                  const isCritical =
                    reasons.includes(ANOMALY_REASON.TSUNAMI) ||
                    severity === SEVERITY_LEVEL.MAJOR;
                  const isFocused = focusedEventId === event.id;

                  let rowClass =
                    'scroll-mt-20 cursor-pointer transition-colors duration-150 hover:bg-zinc-900/70 focus:bg-zinc-900/70 focus:outline-none';
                  if (isFocused) {
                    rowClass =
                      'scroll-mt-20 cursor-pointer bg-zinc-800/75 ring-1 ring-inset ring-sky-500/50 transition-colors duration-150 focus:outline-none';
                  } else if (isCritical) {
                    rowClass =
                      'scroll-mt-20 cursor-pointer border-l-2 border-l-rose-500 bg-rose-950/15 transition-colors duration-150 hover:bg-rose-950/25 focus:outline-none';
                  } else if (isUnusual) {
                    rowClass =
                      'scroll-mt-20 cursor-pointer border-l-2 border-l-orange-500 bg-orange-950/10 transition-colors duration-150 hover:bg-orange-950/20 focus:outline-none';
                  }

                  return (
                    <tr
                      key={event.id}
                      ref={setRowRef(event.id)}
                      tabIndex={0}
                      aria-selected={isFocused}
                      onClick={() =>
                        onSelectEvent(isFocused ? null : event.id)
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectEvent(isFocused ? null : event.id);
                        }
                      }}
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

          <TablePagination
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </>
      )}
    </section>
  );
}
