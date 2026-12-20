import { useState } from 'react';
import type { EarthquakeEvent } from '../api/types';
import { ANOMALY_THRESHOLDS, type AnomalyReason } from '../lib/constants';
import type { HourlyActivityPoint, MagnitudeBucket } from '../lib/seismic';
import { SEVERITY_THEME } from '../lib/theme';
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

type ChartView = 'magnitude' | 'timeline' | 'depth';

const LEGEND_LEVELS = ['minor', 'light', 'moderate', 'strong'] as const;

const VIEW_DESCRIPTIONS: Record<
  ChartView,
  { title: string; subtitle: (total: number) => string }
> = {
  magnitude: {
    title: 'Magnitude Distribution',
    subtitle: (total) => `${total} matching events across severity bands`,
  },
  timeline: {
    title: '24h Activity Cadence',
    subtitle: () => 'Hourly seismic baseline with anomaly bursts',
  },
  depth: {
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
  const [view, setView] = useState<ChartView>('magnitude');
  const totalEvents = events.length;
  const viewMeta = VIEW_DESCRIPTIONS[view];

  return (
    <section
      aria-label="Seismic charts"
      className="flex h-full flex-col justify-between rounded-lg border border-zinc-800/90 bg-[#111114] p-4"
    >
      <div>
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
            {(
              [
                ['magnitude', 'Magnitude'],
                ['timeline', '24h'],
                ['depth', 'Depth'],
              ] as const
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

        <div className="mt-4 h-[290px] w-full min-w-0">
          {totalEvents === 0 ? (
            <div className="flex h-full items-center justify-center rounded border border-dashed border-zinc-800 text-xs text-zinc-500">
              No events in current filter window
            </div>
          ) : view === 'magnitude' ? (
            <MagnitudeBarView buckets={buckets} totalEvents={totalEvents} />
          ) : view === 'timeline' ? (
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
        {view === 'timeline' ? (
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
            {LEGEND_LEVELS.map((level) => (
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
