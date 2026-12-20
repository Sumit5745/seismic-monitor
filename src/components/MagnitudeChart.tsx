import { useState } from 'react';
import { SEVERITY_LEGEND_ORDER } from '../config/seismic';
import { SEVERITY_THEME } from '../config/theme';
import { ANOMALY_THRESHOLDS, CHART_VIEW } from '../constants';
import type {
  AnomalyReason,
  ChartView,
  EarthquakeEvent,
  HourlyActivityPoint,
  MagnitudeBucket,
} from '../types/earthquake';
import { DepthScatterView } from './charts/DepthScatterView';
import { MagnitudeBarView } from './charts/MagnitudeBarView';
import { TimelineChartView } from './charts/TimelineChartView';

interface MagnitudeChartProps {
  events: EarthquakeEvent[];
  buckets: MagnitudeBucket[];
  timeline: HourlyActivityPoint[];
  anomalyMap: Record<string, AnomalyReason[]>;
  onSelectEvent: (eventId: string) => void;
}

const CHART_TABS: ReadonlyArray<{ id: ChartView; label: string }> = [
  { id: CHART_VIEW.MAGNITUDE, label: 'Magnitude' },
  { id: CHART_VIEW.TIMELINE, label: '24h' },
  { id: CHART_VIEW.DEPTH, label: 'Depth' },
];

const VIEW_DESCRIPTIONS: Record<
  ChartView,
  { title: string; subtitle: (total: number) => string }
> = {
  [CHART_VIEW.MAGNITUDE]: {
    title: 'Magnitude Distribution',
    subtitle: (total) => `${total} matching events across severity bands`,
  },
  [CHART_VIEW.TIMELINE]: {
    title: '24h Activity Cadence',
    subtitle: () => 'Hourly seismic baseline with anomaly bursts',
  },
  [CHART_VIEW.DEPTH]: {
    title: 'Depth vs. Magnitude',
    subtitle: () =>
      `Shallow zone (≤ ${ANOMALY_THRESHOLDS.shallowDepthKm} km) shaded · click point to inspect`,
  },
};

export function MagnitudeChart({
  events,
  buckets,
  timeline,
  anomalyMap,
  onSelectEvent,
}: MagnitudeChartProps) {
  const [view, setView] = useState<ChartView>(CHART_VIEW.MAGNITUDE);
  const totalEvents = events.length;
  const viewMeta = VIEW_DESCRIPTIONS[view];

  return (
    <section
      aria-label="Seismic charts"
      className="flex h-full flex-col justify-between rounded-lg border border-zinc-800/90 bg-[#111114] p-4"
    >
      <div className="flex flex-1 flex-col">
        <div className="flex min-h-[2.5rem] flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold tracking-wide text-zinc-200 uppercase">
              {viewMeta.title}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              {viewMeta.subtitle(totalEvents)}
            </p>
          </div>

          <div
            className="inline-flex h-7 items-center rounded-md border border-zinc-800 bg-[#09090b] p-0.5 text-xs"
            role="tablist"
            aria-label="Chart view"
          >
            {CHART_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={view === tab.id}
                onClick={() => setView(tab.id)}
                className={`cursor-pointer rounded px-2.5 py-0.5 text-[11px] font-medium transition-colors duration-150 ${
                  view === tab.id
                    ? 'bg-zinc-800 text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 min-h-[340px] w-full flex-1 min-w-0">
          {totalEvents === 0 ? (
            <div className="flex h-full items-center justify-center rounded border border-dashed border-zinc-800 text-xs text-zinc-500">
              No events in current filter window
            </div>
          ) : view === CHART_VIEW.MAGNITUDE ? (
            <MagnitudeBarView buckets={buckets} totalEvents={totalEvents} />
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

      <div className="mt-3 flex min-h-[24px] flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-2.5 text-[11px] text-zinc-500">
        {view === CHART_VIEW.TIMELINE ? (
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-sky-500" />
              Hourly total (area)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-orange-500" />
              Unusual bursts (bars)
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            {SEVERITY_LEGEND_ORDER.map((level) => (
              <span key={level} className="flex items-center gap-1.5">
                <span
                  className={`h-2 w-2 rounded-full ${SEVERITY_THEME[level].dotClass}`}
                />
                {SEVERITY_THEME[level].label} ({SEVERITY_THEME[level].rangeLabel})
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
