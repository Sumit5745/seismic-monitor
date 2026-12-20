import { AlertOctagon, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import {
  UI_LIMITS,
  type AlertLevel,
  type AnomalyReason,
} from '../lib/constants';
import { formatMagnitude, formatTimeAgo } from '../lib/format';
import type { AlertSummary, AnomalyFilter, UnusualEvent } from '../lib/seismic';
import { ALERT_LEVEL_THEME, ANOMALY_THEME } from '../lib/theme';

interface AlertBannerProps {
  alertSummary: AlertSummary;
  unusualEvents: UnusualEvent[];
  reasonCounts: Record<AnomalyReason, number>;
  anomalyFilter: AnomalyFilter;
  isStale: boolean;
  onSelectAnomalyFilter: (filter: AnomalyFilter) => void;
  onFocusEvent: (eventId: string) => void;
}

const LEVEL_ICONS: Record<AlertLevel, typeof Info> = {
  normal: CheckCircle2,
  watch: Info,
  warning: AlertTriangle,
  critical: AlertOctagon,
};

const REASON_ORDER: readonly AnomalyReason[] = [
  'tsunami',
  'strong',
  'shallow',
  'cluster',
];

export function AlertBanner({
  alertSummary,
  unusualEvents,
  reasonCounts,
  anomalyFilter,
  isStale,
  onSelectAnomalyFilter,
  onFocusEvent,
}: AlertBannerProps) {
  const theme = ALERT_LEVEL_THEME[alertSummary.level];
  const Icon = LEVEL_ICONS[alertSummary.level];
  const topAnomalies = unusualEvents.slice(0, UI_LIMITS.topBannerAnomalies);
  const activeReasons = REASON_ORDER.filter((reason) => reasonCounts[reason] > 0);

  return (
    <section
      aria-label="Live alert banner"
      className={`rounded-lg border border-zinc-800/90 border-l-2 bg-[#111114] p-4 transition-colors duration-200 ${theme.accentBorder}`}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <Icon className="mt-0.5 h-4 w-4 shrink-0 text-zinc-200" aria-hidden="true" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 font-mono-num text-[10px] font-medium text-zinc-300">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isStale ? 'bg-amber-400' : 'animate-pulse bg-emerald-400'
                  }`}
                  aria-hidden="true"
                />
                {isStale ? 'STALE' : 'LIVE'}
              </span>
              <span
                className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium uppercase ${theme.badge}`}
              >
                {alertSummary.activeCard.label}
              </span>
              <h2 className="text-sm font-medium text-zinc-100">
                {alertSummary.headline}
              </h2>
            </div>
            <p className="mt-1 text-xs text-zinc-400">{alertSummary.rationale}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {activeReasons.map((reason) => {
            const meta = ANOMALY_THEME[reason];
            const isSelected = anomalyFilter === reason;
            return (
              <button
                key={reason}
                type="button"
                onClick={() =>
                  onSelectAnomalyFilter(isSelected ? 'all' : reason)
                }
                className={`cursor-pointer rounded border px-2 py-1 text-xs font-medium transition-all duration-150 ${
                  isSelected
                    ? 'border-sky-400/70 bg-sky-500/15 text-sky-200'
                    : `${meta.badgeClass} hover:brightness-110`
                }`}
              >
                {meta.label} · {reasonCounts[reason]}
              </button>
            );
          })}

          {unusualEvents.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onSelectAnomalyFilter(anomalyFilter === 'any' ? 'all' : 'any')
              }
              className={`shrink-0 cursor-pointer rounded border px-2.5 py-1 text-xs font-medium transition-all duration-150 ${
                anomalyFilter === 'any'
                  ? 'border-sky-500/60 bg-sky-500/15 text-sky-200'
                  : 'border-zinc-700/80 bg-zinc-900 text-zinc-300 hover:border-zinc-600 hover:text-zinc-100'
              }`}
            >
              {anomalyFilter === 'any'
                ? 'Showing unusual'
                : `Isolate ${unusualEvents.length}`}
            </button>
          )}
        </div>
      </div>

      {topAnomalies.length > 0 && (
        <div className="mt-3.5 grid grid-cols-1 gap-2 border-t border-zinc-800/80 pt-3 md:grid-cols-2">
          {topAnomalies.map(({ event, reasons }) => (
            <button
              key={event.id}
              type="button"
              onClick={() => onFocusEvent(event.id)}
              className="group flex cursor-pointer items-center justify-between gap-3 rounded-md border border-zinc-800/80 bg-zinc-950/70 px-3 py-2 text-left transition-all duration-150 hover:border-zinc-700 hover:bg-zinc-900/90"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono-num text-xs font-semibold text-orange-300">
                    M {formatMagnitude(event.magnitude)}
                  </span>
                  <span className="truncate text-xs font-medium text-zinc-200 group-hover:text-white">
                    {event.place}
                  </span>
                </div>
                <div className="font-mono-num mt-0.5 text-[11px] text-zinc-500">
                  {event.depthKm.toFixed(1)} km · {formatTimeAgo(event.time)}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap justify-end gap-1">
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
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
