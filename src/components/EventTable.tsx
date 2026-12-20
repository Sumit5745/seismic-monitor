import { ArrowDown, ArrowUp, ArrowUpDown, ExternalLink } from 'lucide-react';
import type { EarthquakeEvent } from '../api/types';
import {
  formatDepth,
  formatEventTimestamp,
  formatMagnitude,
  formatTimeAgo,
} from '../lib/format';
import {
  classifySeverity,
  type AnomalyReason,
  type EventSort,
  type SeverityLevel,
  type SortField,
} from '../lib/seismic';

interface EventTableProps {
  events: EarthquakeEvent[];
  anomalyMap: Record<string, AnomalyReason[]>;
  sort: EventSort;
  onSortChange: (field: SortField) => void;
  onResetFilters: () => void;
}

const SEVERITY_PILL: Record<SeverityLevel, string> = {
  minor: 'border-slate-700 bg-slate-800/70 text-slate-300',
  light: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  moderate: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  strong: 'border-orange-500/50 bg-orange-500/20 text-orange-300',
  major: 'border-rose-500/60 bg-rose-500/20 text-rose-200',
};

const ANOMALY_LABEL: Record<AnomalyReason, string> = {
  tsunami: 'Tsunami',
  strong: 'M5.0+',
  shallow: 'Shallow',
  cluster: 'Cluster',
};

function SortIcon({
  field,
  currentSort,
}: {
  field: SortField;
  currentSort: EventSort;
}) {
  if (currentSort.field !== field) {
    return <ArrowUpDown className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />;
  }
  return currentSort.direction === 'asc' ? (
    <ArrowUp className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
  ) : (
    <ArrowDown className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
  );
}

export function EventTable({
  events,
  anomalyMap,
  sort,
  onSortChange,
  onResetFilters,
}: EventTableProps) {
  const visibleEvents = events.slice(0, 100);

  return (
    <section
      aria-label="Recent seismic events"
      className="overflow-hidden rounded-xl border border-slate-800/90 bg-slate-900/80"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3 sm:px-5">
        <div>
          <h2 className="text-sm font-semibold tracking-wide text-slate-200 uppercase">
            Event Feed
          </h2>
          <p className="text-xs text-slate-400">
            Showing {visibleEvents.length} of {events.length} matching events
          </p>
        </div>
      </div>

      {visibleEvents.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <p className="text-sm font-medium text-slate-200">
            No earthquakes match the active filters
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Lower the magnitude threshold or clear the region search query.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-4 cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-xs font-medium tracking-wide text-slate-400 uppercase">
                <th className="px-4 py-3 sm:px-5">
                  <button
                    type="button"
                    onClick={() => onSortChange('magnitude')}
                    className="inline-flex cursor-pointer items-center gap-1.5 hover:text-slate-200"
                  >
                    Mag
                    <SortIcon field="magnitude" currentSort={sort} />
                  </button>
                </th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => onSortChange('place')}
                    className="inline-flex cursor-pointer items-center gap-1.5 hover:text-slate-200"
                  >
                    Location
                    <SortIcon field="place" currentSort={sort} />
                  </button>
                </th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => onSortChange('depth')}
                    className="inline-flex cursor-pointer items-center gap-1.5 hover:text-slate-200"
                  >
                    Depth
                    <SortIcon field="depth" currentSort={sort} />
                  </button>
                </th>
                <th className="px-4 py-3">Flags</th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => onSortChange('time')}
                    className="inline-flex cursor-pointer items-center gap-1.5 hover:text-slate-200"
                  >
                    Time
                    <SortIcon field="time" currentSort={sort} />
                  </button>
                </th>
                <th className="px-4 py-3 text-right sm:px-5">USGS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {visibleEvents.map((event) => {
                const severity = classifySeverity(event.magnitude);
                const reasons = anomalyMap[event.id] ?? [];

                return (
                  <tr
                    key={event.id}
                    className="transition hover:bg-slate-800/35"
                  >
                    <td className="px-4 py-3 whitespace-nowrap sm:px-5">
                      <span
                        className={`inline-flex min-w-[3.2rem] items-center justify-center rounded-md border px-2 py-0.5 text-xs font-semibold tabular-nums ${SEVERITY_PILL[severity]}`}
                      >
                        {formatMagnitude(event.magnitude)}
                      </span>
                    </td>
                    <td className="max-w-xs px-4 py-3">
                      <div className="truncate font-medium text-slate-100">
                        {event.place}
                      </div>
                      <div className="text-xs text-slate-400">
                        {event.region} · {event.latitude.toFixed(2)},{' '}
                        {event.longitude.toFixed(2)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap tabular-nums text-slate-300">
                      {formatDepth(event.depthKm)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {reasons.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {reasons.map((reason) => (
                            <span
                              key={reason}
                              className="rounded border border-orange-500/40 bg-orange-500/15 px-1.5 py-0.5 text-[11px] font-medium text-orange-300"
                            >
                              {ANOMALY_LABEL[reason]}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="text-xs font-medium text-slate-200 tabular-nums">
                        {formatTimeAgo(event.time)}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {formatEventTimestamp(event.time)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap sm:px-5">
                      {event.url ? (
                        <a
                          href={event.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open USGS event ${event.id}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
                        >
                          Detail
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-xs text-slate-600">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
