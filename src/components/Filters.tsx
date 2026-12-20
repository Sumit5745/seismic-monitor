import { RotateCcw, Search } from 'lucide-react';
import {
  isAnomalyFilter,
  type AnomalyFilter,
  type EventFilters,
} from '../lib/seismic';

interface FiltersProps {
  filters: EventFilters;
  matchedCount: number;
  totalCount: number;
  onChange: (next: EventFilters) => void;
  onReset: () => void;
}

const MAG_PRESETS: ReadonlyArray<{ label: string; value: number }> = [
  { label: 'All', value: 0 },
  { label: 'M 2.5+', value: 2.5 },
  { label: 'M 4.0+', value: 4.0 },
  { label: 'M 5.0+', value: 5.0 },
];

const ANOMALY_OPTIONS: ReadonlyArray<{ label: string; value: AnomalyFilter }> = [
  { label: 'All events', value: 'all' },
  { label: 'Any unusual', value: 'any' },
  { label: 'Strong (M5.0+)', value: 'strong' },
  { label: 'Shallow (<=10 km)', value: 'shallow' },
  { label: '6h Cluster', value: 'cluster' },
  { label: 'Tsunami flag', value: 'tsunami' },
];

export function Filters({
  filters,
  matchedCount,
  totalCount,
  onChange,
  onReset,
}: FiltersProps) {
  const isDirty =
    filters.minMagnitude > 0 ||
    filters.regionQuery.trim().length > 0 ||
    filters.anomalyFilter !== 'all';

  return (
    <section
      aria-label="Filter seismic events"
      className="flex flex-col gap-3 rounded-lg border border-zinc-800/90 bg-[#111114] p-3.5 lg:flex-row lg:items-center lg:justify-between"
    >
      <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filters.regionQuery}
            onChange={(e) =>
              onChange({ ...filters, regionQuery: e.target.value })
            }
            placeholder="Filter by region or place..."
            aria-label="Search region or place"
            className="h-8 w-full rounded-md border border-zinc-800 bg-[#09090b] pr-3 pl-8 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-600 focus:outline-none"
          />
        </div>

        <div
          className="inline-flex h-8 items-center rounded-md border border-zinc-800 bg-[#09090b] p-0.5"
          role="group"
          aria-label="Minimum magnitude"
        >
          {MAG_PRESETS.map((preset) => {
            const active = filters.minMagnitude === preset.value;
            return (
              <button
                key={preset.value}
                type="button"
                onClick={() =>
                  onChange({ ...filters, minMagnitude: preset.value })
                }
                className={`h-full cursor-pointer rounded px-2.5 text-xs font-medium transition-colors duration-150 ${
                  active
                    ? 'bg-zinc-800 text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <select
          aria-label="Filter by anomaly type"
          value={filters.anomalyFilter}
          onChange={(e) => {
            if (isAnomalyFilter(e.target.value)) {
              onChange({ ...filters, anomalyFilter: e.target.value });
            }
          }}
          className="h-8 cursor-pointer rounded-md border border-zinc-800 bg-[#09090b] px-2.5 text-xs font-medium text-zinc-200 focus:border-zinc-600 focus:outline-none"
        >
          {ANOMALY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex h-8 items-center justify-between gap-3 lg:justify-end">
        <span className="font-mono-num text-xs text-zinc-500">
          {matchedCount} / {totalCount}
        </span>

        {isDirty && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 px-2.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-zinc-100"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Reset
          </button>
        )}
      </div>
    </section>
  );
}
