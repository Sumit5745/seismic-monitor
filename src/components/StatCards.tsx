import { Activity, AlertTriangle, Clock, Gauge } from 'lucide-react';
import type { EarthquakeEvent } from '../api/types';
import { formatDepth, formatMagnitude, formatTimeAgo } from '../lib/format';
import { classifySeverity, type UnusualEvent } from '../lib/seismic';
import { SEVERITY_META } from '../lib/severity';

interface StatCardsProps {
  events: EarthquakeEvent[];
  filteredCount: number;
  unusualEvents: UnusualEvent[];
  clusterCount: number;
}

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
      className="grid grid-cols-1 overflow-hidden rounded-lg border border-zinc-800/90 bg-[#111114] sm:grid-cols-2 xl:grid-cols-4 xl:divide-x xl:divide-zinc-800/80"
    >
      <div className="border-b border-zinc-800/80 p-4 sm:border-r xl:border-r-0 xl:border-b-0">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>24h Events</span>
          <Activity className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
        </div>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="font-mono-num text-2xl font-semibold tracking-tight text-zinc-50">
            {events.length}
          </span>
          {hasFilterActive && (
            <span className="font-mono-num text-xs text-sky-400">
              {filteredCount} filtered
            </span>
          )}
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          {clusterCount > 0
            ? `${clusterCount} active 6h cluster${clusterCount > 1 ? 's' : ''}`
            : 'Global USGS network'}
        </p>
      </div>

      <div className="border-b border-zinc-800/80 p-4 xl:border-b-0">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>Peak Magnitude</span>
          <Gauge className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
        </div>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span
            className={`font-mono-num text-2xl font-semibold tracking-tight ${SEVERITY_META[strongestSeverity].textClass}`}
          >
            {strongest ? `M ${formatMagnitude(strongest.magnitude)}` : '—'}
          </span>
          {strongest && (
            <span className="font-mono-num text-xs text-zinc-400">
              {formatDepth(strongest.depthKm)}
            </span>
          )}
        </div>
        <p
          className="mt-1 truncate text-xs text-zinc-500"
          title={strongest?.place}
        >
          {strongest ? strongest.place : 'No events recorded'}
        </p>
      </div>

      <div className="border-b border-zinc-800/80 p-4 sm:border-r sm:border-b-0 xl:border-r-0">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>Latest Rupture</span>
          <Clock className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
        </div>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="font-mono-num text-2xl font-semibold tracking-tight text-zinc-50">
            {latest ? formatTimeAgo(latest.time) : '—'}
          </span>
          {latest && (
            <span className="font-mono-num text-xs text-zinc-400">
              M {formatMagnitude(latest.magnitude)}
            </span>
          )}
        </div>
        <p
          className="mt-1 truncate text-xs text-zinc-500"
          title={latest?.place}
        >
          {latest ? latest.place : 'Waiting for feed'}
        </p>
      </div>

      <div className="p-4">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>Flagged Unusual</span>
          <AlertTriangle
            className={`h-3.5 w-3.5 ${unusualEvents.length > 0 ? 'text-orange-400' : 'text-zinc-500'}`}
            aria-hidden="true"
          />
        </div>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="font-mono-num text-2xl font-semibold tracking-tight text-zinc-50">
            {unusualEvents.length}
          </span>
          <span className="text-xs text-zinc-500">
            {unusualEvents.length === 1 ? 'anomaly' : 'anomalies'}
          </span>
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          M5.0+, shallow M4+, 6h swarm, tsunami
        </p>
      </div>
    </section>
  );
}
