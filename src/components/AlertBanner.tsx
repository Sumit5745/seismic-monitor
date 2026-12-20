import { AlertOctagon, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { formatMagnitude, formatTimeAgo } from '../lib/format';
import type {
  AlertLevel,
  AlertSummary,
  AnomalyFilter,
  AnomalyReason,
  UnusualEvent,
} from '../lib/seismic';
import { ANOMALY_META } from '../lib/severity';

interface AlertBannerProps {
  alertSummary: AlertSummary;
  unusualEvents: UnusualEvent[];
  reasonCounts: Record<AnomalyReason, number>;
  anomalyFilter: AnomalyFilter;
  isStale: boolean;
  onSelectAnomalyFilter: (filter: AnomalyFilter) => void;
  onFocusEvent: (eventId: string) => void;
}

const LEVEL_STYLES: Record<
  AlertLevel,
  { container: string; badge: string; icon: typeof Info }
> = {
  normal: {
    container: 'border-emerald-900/60 bg-emerald-950/20',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    icon: CheckCircle2,
  },
  watch: {
    container: 'border-amber-800/60 bg-amber-950/20',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    icon: Info,
  },
  warning: {
    container: 'border-orange-700/70 bg-orange-950/25',
    badge: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
    icon: AlertTriangle,
  },
  critical: {
    container: 'border-rose-700/80 bg-rose-950/30',
    badge: 'bg-rose-500/20 text-rose-200 border-rose-500/50',
    icon: AlertOctagon,
  },
};

const REASON_ORDER: AnomalyReason[] = ['tsunami', 'strong', 'shallow', 'cluster'];

export function AlertBanner({
  alertSummary,
  unusualEvents,
  reasonCounts,
  anomalyFilter,
  isStale,
  onSelectAnomalyFilter,
  onFocusEvent,
}: AlertBannerProps) {
  const style = LEVEL_STYLES[alertSummary.level];
  const Icon = style.icon;
  const topAnomalies = unusualEvents.slice(0, 4);
  const activeReasons = REASON_ORDER.filter((reason) => reasonCounts[reason] > 0);

  return (
    <section
      aria-label="Live alert banner"
      className={`rounded-xl border p-4 sm:p-5 ${style.container}`}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-3">
          <Icon className="mt-0.5 h-5 w-5 shrink-0 text-slate-100" aria-hidden="true" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-slate-950/70 px-2 py-0.5 text-[11px] font-medium text-slate-200">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isStale ? 'bg-amber-400' : 'animate-pulse bg-emerald-400'
                  }`}
                  aria-hidden="true"
                />
                {isStale ? 'STALE' : 'LIVE'}
              </span>
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold tracking-wide uppercase ${style.badge}`}
              >
                {alertSummary.activeCard.label}
              </span>
              <h2 className="text-base font-semibold text-slate-100">
                {alertSummary.headline}
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-300">{alertSummary.rationale}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeReasons.map((reason) => {
            const meta = ANOMALY_META[reason];
            const isSelected = anomalyFilter === reason;
            return (
              <button
                key={reason}
                type="button"
                onClick={() =>
                  onSelectAnomalyFilter(isSelected ? 'all' : reason)
                }
                className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                  isSelected
                    ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                    : `${meta.badgeClass} hover:opacity-90`
                }`}
              >
                {meta.label}: {reasonCounts[reason]}
              </button>
            );
          })}

          {unusualEvents.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onSelectAnomalyFilter(anomalyFilter === 'any' ? 'all' : 'any')
              }
              className={`shrink-0 cursor-pointer rounded-lg border px-3 py-1 text-xs font-medium transition ${
                anomalyFilter === 'any'
                  ? 'border-sky-500/60 bg-sky-500/20 text-sky-200'
                  : 'border-slate-700 bg-slate-900/80 text-slate-200 hover:border-slate-600'
              }`}
            >
              {anomalyFilter === 'any'
                ? 'Showing all unusual'
                : `View all ${unusualEvents.length} unusual`}
            </button>
          )}
        </div>
      </div>

      {topAnomalies.length > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {topAnomalies.map(({ event, reasons }) => (
            <button
              key={event.id}
              type="button"
              onClick={() => onFocusEvent(event.id)}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-800/80 bg-slate-950/70 px-3 py-2.5 text-left transition hover:border-orange-500/50 hover:bg-slate-900/90"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold tabular-nums text-orange-300">
                    M {formatMagnitude(event.magnitude)}
                  </span>
                  <span className="truncate text-sm text-slate-100">
                    {event.place}
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-slate-400">
                  {event.depthKm.toFixed(1)} km depth · {formatTimeAgo(event.time)}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap justify-end gap-1">
                {reasons.map((reason) => {
                  const badge = ANOMALY_META[reason];
                  return (
                    <span
                      key={reason}
                      className={`rounded border px-1.5 py-0.5 text-[11px] font-medium ${badge.badgeClass}`}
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
