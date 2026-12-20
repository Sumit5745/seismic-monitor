import { useState } from 'react';
import { SEVERITY_LEGEND_ORDER } from '../../config/seismic';
import { SEVERITY_THEME } from '../../config/theme';
import { ANOMALY_THRESHOLDS, CHART_VIEW } from '../../constants';
import type {
  AnomalyReason,
  ChartView,
  EarthquakeEvent,
  HourlyActivityPoint,
} from '../../types/earthquake';
import { DepthScatterView } from './DepthScatterView';
import { TimelineChartView } from './TimelineChartView';

interface ActivityChartProps {
  events: EarthquakeEvent[];
  timeline: HourlyActivityPoint[];
  anomalyMap: Record<string, AnomalyReason[]>;
  onSelectEvent: (eventId: string) => void;
}

type ActivityTab = typeof CHART_VIEW.TIMELINE | typeof CHART_VIEW.DEPTH;

export function ActivityChart({
  events,
  timeline,
  anomalyMap,
  onSelectEvent,
}: ActivityChartProps) {
  const [view, setView] = useState<ActivityTab>(CHART_VIEW.TIMELINE);
  const totalEvents = events.length;

  return (
    <section
      aria-label="Seismic cadence and depth profile"
      className="flex h-full flex-col justify-between rounded-lg border border-zinc-800/90 bg-[#111114] p-4"
    >
      <div>
        <div className="flex min-h-[2.5rem] flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold tracking-wide text-zinc-200 uppercase">
              {view === CHART_VIEW.TIMELINE
                ? '24h Activity Cadence'
                : 'Depth vs. Magnitude'}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              {view === CHART_VIEW.TIMELINE
                ? 'Hourly seismic baseline with anomaly bursts'
                : `Shallow zone (≤ ${ANOMALY_THRESHOLDS.shallowDepthKm} km) shaded · click point to inspect`}
            </p>
          </div>

          <div
            className="inline-flex h-7 items-center rounded-md border border-zinc-800 bg-[#09090b] p-0.5 text-xs"
            role="tablist"
            aria-label="Activity chart view"
          >
            {(
              [
                [CHART_VIEW.TIMELINE, '24h Cadence'],
                [CHART_VIEW.DEPTH, 'Depth vs Mag'],
              ] as ReadonlyArray<readonly [ActivityTab & ChartView, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={view === key}
                onClick={() => setView(key)}
                className={`cursor-pointer rounded px-2.5 py-0.5 text-[11px] font-medium transition-colors duration-150 ${
                  view === key
                    ? 'bg-zinc-800 text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 h-[230px] w-full min-w-0">
          {totalEvents === 0 ? (
            <div className="flex h-full items-center justify-center rounded border border-dashed border-zinc-800 text-xs text-zinc-500">
              No events in current filter window
            </div>
          ) : view === CHART_VIEW.TIMELINE ? (
            <TimelineChartView timeline={timeline} />
          ) : (
            <DepthScatterView
              events={events}
              anomalyMap={anomalyMap}
              onSelectEvent={onSelectEvent}
            />
          )}
        </div>
      </div>

      <div className="mt-3 flex min-h-[24px] flex-wrap items-center gap-3 border-t border-zinc-800/80 pt-2.5 text-[11px] text-zinc-500">
        {view === CHART_VIEW.TIMELINE ? (
          <>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-sky-500" />
              Hourly total (area)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-orange-500" />
              Unusual bursts (bars)
            </span>
          </>
        ) : (
          SEVERITY_LEGEND_ORDER.map((level) => (
            <span key={level} className="flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${SEVERITY_THEME[level].dotClass}`}
              />
              {SEVERITY_THEME[level].label} ({SEVERITY_THEME[level].rangeLabel})
            </span>
          ))
        )}
      </div>
    </section>
  );
}
