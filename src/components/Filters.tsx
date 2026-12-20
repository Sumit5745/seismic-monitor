import { RotateCcw, Search } from 'lucide-react';
import type { EventFilters } from '../lib/seismic';

interface FiltersProps {
  filters: EventFilters;
  onChange: (next: EventFilters) => void;
  onReset: () => void;
}

const MAG_PRESETS: Array<{ label: string; value: number }> = [
  { label: 'All magnitudes', value: 0 },
  { label: 'M 2.5+', value: 2.5 },
  { label: 'M 4.0+', value: 4.0 },
  { label: 'M 5.0+', value: 5.0 },
];

export function Filters({ filters, onChange, onReset }: FiltersProps) {
  const isDirty =
    filters.minMagnitude > 0 ||
    filters.regionQuery.trim().length > 0 ||
    filters.onlyUnusual;

  return (
    <section
      aria-label="Filter seismic events"
      className="flex flex-col gap-3 rounded-xl border border-slate-800/90 bg-slate-900/80 p-4 lg:flex-row lg:items-center lg:justify-between"
    >
      <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filters.regionQuery}
            onChange={(e) =>
              onChange({ ...filters, regionQuery: e.target.value })
            }
            placeholder="Search region or place (e.g. Alaska, Japan)"
            aria-label="Search region or place"
            className="w-full rounded-lg border border-slate-700/80 bg-slate-950/90 py-2 pr-3 pl-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Minimum magnitude">
          {MAG_PRESETS.map((preset) => {
            const active = filters.minMagnitude === preset.value;
            return (
              <button
                key={preset.value}
                type="button"
                onClick={() =>
                  onChange({ ...filters, minMagnitude: preset.value })
                }
                className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-sky-500/70 bg-sky-500/20 text-sky-200'
                    : 'border-slate-700/80 bg-slate-950/60 text-slate-300 hover:border-slate-600'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300 select-none">
          <input
            type="checkbox"
            checked={filters.onlyUnusual}
            onChange={(e) =>
              onChange({ ...filters, onlyUnusual: e.target.checked })
            }
            className="h-4 w-4 rounded border-slate-700 bg-slate-950 text-orange-500 focus:ring-orange-500"
          />
          Unusual only
        </label>

        {isDirty && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        )}
      </div>
    </section>
  );
}
