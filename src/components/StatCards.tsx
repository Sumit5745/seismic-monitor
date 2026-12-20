import { Activity, AlertTriangle, Clock, Gauge } from 'lucide-react';
import type { EarthquakeEvent } from '../api/types';
import { formatDepth, formatMagnitude, formatTimeAgo } from '../lib/format';
import { classifySeverity, type UnusualEvent } from '../lib/seismic';

interface StatCardsProps {
  events: EarthquakeEvent[];
  filteredCount: number;
  unusualEvents: UnusualEvent[];
  clusterCount: number;
}

const SEVERITY_ACCENT: Record<string, string> = {
  minor: 'text-slate-300',
  light: 'text-sky-400',
  moderate: 'text-amber-400',
  strong: 'text-orange-400',
  major: 'text-rose-400',
};

export function StatCards({
  events,
  filteredCount,
  unusualEvents,
  clusterCount,
}: StatCardsProps) {
  const strongest = events.reduce<EarthquakeEvent | null>((best, curr) => {
    if (curr.magnitude === null) {
      return best;
    }
    if (!best || best.magnitude === null || curr.magnitude > best.magnitude) {
      return curr;
    }
    return best;
  }, null);

  const latest = events[0] ?? null;
  const strongestSeverity = classifySeverity(strongest?.magnitude ?? null);
  const hasFilterActive = filteredCount !== events.length;

  return (
    <section
      aria-label="Current seismic overview"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <div className="rounded-xl border border-slate-800/90 bg-slate-900/80 p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium tracking-wide text-slate-400 uppercase">
            Events (24h)
          </span>
          <Activity className="h-4 w-4 text-sky-400" aria-hidden="true" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-semibold tabular-nums text-slate-50">
            {events.length}
          </span>
          {hasFilterActive && (
            <span className="text-xs text-sky-400 tabular-nums">
              {filteredCount} shown
            </span>
          )}
        </div>
        <p className="mt-1 text-xs text-slate-400">
          {clusterCount > 0
            ? `${clusterCount} localized swarm${clusterCount > 1 ? 's' : ''} detected`
            : 'Across global USGS monitoring stations'}
        </p>
      </div>

      <div className="rounded-xl border border-slate-800/90 bg-slate-900/80 p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium tracking-wide text-slate-400 uppercase">
            Strongest (24h)
          </span>
          <Gauge className="h-4 w-4 text-amber-400" aria-hidden="true" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span
            className={`text-2xl font-semibold tabular-nums ${SEVERITY_ACCENT[strongestSeverity] ?? 'text-slate-100'}`}
          >
            {strongest ? `M ${formatMagnitude(strongest.magnitude)}` : '—'}
          </span>
          {strongest && (
            <span className="text-xs text-slate-400 tabular-nums">
              {formatDepth(strongest.depthKm)} depth
            </span>
          )}
        </div>
        <p
          className="mt-1 truncate text-xs text-slate-400"
          title={strongest?.place}
        >
          {strongest ? strongest.place : 'No events recorded'}
        </p>
      </div>

      <div className="rounded-xl border border-slate-800/90 bg-slate-900/80 p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium tracking-wide text-slate-400 uppercase">
            Latest Event
          </span>
          <Clock className="h-4 w-4 text-emerald-400" aria-hidden="true" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-semibold tabular-nums text-slate-50">
            {latest ? formatTimeAgo(latest.time) : '—'}
          </span>
          {latest && (
            <span className="text-xs font-medium text-slate-300 tabular-nums">
              M {formatMagnitude(latest.magnitude)}
            </span>
          )}
        </div>
        <p
          className="mt-1 truncate text-xs text-slate-400"
          title={latest?.place}
        >
          {latest ? latest.place : 'Waiting for feed'}
        </p>
      </div>

      <div className="rounded-xl border border-slate-800/90 bg-slate-900/80 p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium tracking-wide text-slate-400 uppercase">
            Flagged Unusual
          </span>
          <AlertTriangle
            className={`h-4 w-4 ${unusualEvents.length > 0 ? 'text-orange-400' : 'text-slate-500'}`}
            aria-hidden="true"
          />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-semibold tabular-nums text-slate-50">
            {unusualEvents.length}
          </span>
          <span className="text-xs text-slate-400">
            {unusualEvents.length === 1 ? 'event' : 'events'}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          M5.0+, shallow M4.0+, 6h clusters, or tsunami
        </p>
      </div>
    </section>
  );
}
