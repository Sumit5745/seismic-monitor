import { Activity, AlertTriangle, Clock, Gauge } from 'lucide-react';
import { ANOMALY_THRESHOLDS } from '../constants';
import { classifySeverity } from '../lib/anomalies';
import { formatDepth, formatMagnitude, formatTimeAgo } from '../lib/format';
import { countEventsSince } from '../lib/structures';
import type { EarthquakeEvent, UnusualEvent } from '../types/earthquake';
import { SEVERITY_THEME } from '../config/theme';

interface StatCardsProps {
  events: EarthquakeEvent[];
  filteredCount: number;
  unusualEvents: UnusualEvent[];
  clusterCount: number;
  lastUpdated: number | null;
}

const ONE_HOUR_MS = 3_600_000;

export function StatCards({
  events,
  filteredCount,
  unusualEvents,
  clusterCount,
  lastUpdated,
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
  const referenceNow =
    lastUpdated !== null
      ? Math.max(lastUpdated, latest?.time ?? 0)
      : (latest?.time ?? 0);
  const lastHourCount =
    referenceNow > 0 ? countEventsSince(events, referenceNow - ONE_HOUR_MS) : 0;
  const strongestSeverity = classifySeverity(strongest?.magnitude ?? null);
  const hasFilterActive = filteredCount !== events.length;

  return (
    <section
      aria-label="Current seismic overview"
      className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-zinc-800/90 bg-zinc-800/80 sm:grid-cols-2 xl:grid-cols-4"
    >
      <div className="flex flex-col justify-between bg-[#111114] p-4">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>24h Events</span>
          <Activity className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-mono-num text-2xl font-semibold tracking-tight text-zinc-50">
            {events.length}
          </span>
          {hasFilterActive ? (
            <span className="font-mono-num text-xs text-sky-400">
              {filteredCount} shown
            </span>
          ) : (
            <span className="font-mono-num text-xs text-zinc-400">
              {lastHourCount} in 1h
            </span>
          )}
        </div>
        <p className="mt-1.5 text-xs text-zinc-500">
          {clusterCount > 0
            ? `${clusterCount} active ${ANOMALY_THRESHOLDS.clusterWindowHours}h swarm${clusterCount > 1 ? 's' : ''}`
            : 'Global USGS network'}
        </p>
      </div>

      <div className="flex flex-col justify-between bg-[#111114] p-4">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>Peak Magnitude</span>
          <Gauge className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span
            className={`font-mono-num text-2xl font-semibold tracking-tight ${SEVERITY_THEME[strongestSeverity].textClass}`}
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
          className="mt-1.5 truncate text-xs text-zinc-500"
          title={strongest?.place}
        >
          {strongest ? strongest.place : 'No events recorded'}
        </p>
      </div>

      <div className="flex flex-col justify-between bg-[#111114] p-4">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>Latest Rupture</span>
          <Clock className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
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
          className="mt-1.5 truncate text-xs text-zinc-500"
          title={latest?.place}
        >
          {latest ? latest.place : 'Waiting for feed'}
        </p>
      </div>

      <div className="flex flex-col justify-between bg-[#111114] p-4">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>Flagged Unusual</span>
          <AlertTriangle
            className={`h-3.5 w-3.5 ${unusualEvents.length > 0 ? 'text-orange-400' : 'text-zinc-500'}`}
            aria-hidden="true"
          />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-mono-num text-2xl font-semibold tracking-tight text-zinc-50">
            {unusualEvents.length}
          </span>
          <span className="text-xs text-zinc-500">
            {unusualEvents.length === 1 ? 'anomaly' : 'anomalies'}
          </span>
        </div>
        <p className="mt-1.5 text-xs text-zinc-500">
          M{ANOMALY_THRESHOLDS.strongMagnitude.toFixed(1)}+, shallow M
          {ANOMALY_THRESHOLDS.shallowMinMagnitude.toFixed(0)}+,{' '}
          {ANOMALY_THRESHOLDS.clusterWindowHours}h swarm, tsunami
        </p>
      </div>
    </section>
  );
}
