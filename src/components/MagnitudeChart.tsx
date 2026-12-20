import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { HourlyActivityPoint, MagnitudeBucket } from '../lib/seismic';
import { CHART_COLORS, SEVERITY_THEME } from '../lib/theme';

interface MagnitudeChartProps {
  buckets: MagnitudeBucket[];
  timeline: HourlyActivityPoint[];
  totalEvents: number;
}

type ChartView = 'magnitude' | 'timeline';

interface MagnitudeTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: MagnitudeBucket }>;
}

interface TimelineTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: HourlyActivityPoint }>;
}

function MagnitudeTooltip({ active, payload }: MagnitudeTooltipProps) {
  const bucket = payload?.[0]?.payload;
  if (!active || !bucket) {
    return null;
  }

  const meta = SEVERITY_THEME[bucket.severity];

  return (
    <div className="rounded-md border border-zinc-700/90 bg-zinc-950/95 px-3 py-2 text-xs shadow-xl">
      <div className="flex items-center gap-2">
        <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
        <p className="font-medium text-zinc-100">
          Magnitude {bucket.label} ({meta.label})
        </p>
      </div>
      <div className="font-mono-num mt-1.5 space-y-0.5 text-zinc-400">
        <p>
          Total: <span className="font-medium text-zinc-100">{bucket.count}</span>
        </p>
        <p>
          Unusual:{' '}
          <span className="font-medium text-orange-300">{bucket.unusualCount}</span>
        </p>
      </div>
    </div>
  );
}

function TimelineTooltip({ active, payload }: TimelineTooltipProps) {
  const point = payload?.[0]?.payload;
  if (!active || !point) {
    return null;
  }

  return (
    <div className="rounded-md border border-zinc-700/90 bg-zinc-950/95 px-3 py-2 text-xs shadow-xl">
      <p className="font-mono-num font-medium text-zinc-100">
        {point.hourLabel} window
      </p>
      <div className="font-mono-num mt-1.5 space-y-0.5 text-zinc-400">
        <p>
          Events: <span className="font-medium text-sky-300">{point.count}</span>
        </p>
        <p>
          Unusual:{' '}
          <span className="font-medium text-orange-300">{point.unusualCount}</span>
        </p>
        {point.count > 0 && (
          <p>
            Peak:{' '}
            <span className="font-medium text-zinc-200">
              M {point.maxMagnitude.toFixed(1)}
            </span>
          </p>
        )}
      </div>
    </div>
  );
}

const LEGEND_LEVELS = ['minor', 'light', 'moderate', 'strong'] as const;

export function MagnitudeChart({
  buckets,
  timeline,
  totalEvents,
}: MagnitudeChartProps) {
  const [view, setView] = useState<ChartView>('magnitude');

  return (
    <section
      aria-label="Seismic charts"
      className="flex h-full flex-col justify-between rounded-lg border border-zinc-800/90 bg-[#111114] p-4"
    >
      <div>
        <div className="flex min-h-[2.5rem] flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold tracking-wide text-zinc-200 uppercase">
              {view === 'magnitude'
                ? 'Magnitude Distribution'
                : '24h Activity Cadence'}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              {view === 'magnitude'
                ? `${totalEvents} matching events across severity bands`
                : 'Hourly event frequency and anomaly bursts'}
            </p>
          </div>

          <div
            className="inline-flex h-7 items-center rounded-md border border-zinc-800 bg-[#09090b] p-0.5 text-xs"
            role="tablist"
            aria-label="Chart view"
          >
            <button
              type="button"
              role="tab"
              aria-selected={view === 'magnitude'}
              onClick={() => setView('magnitude')}
              className={`cursor-pointer rounded px-2.5 py-0.5 text-[11px] font-medium transition-colors duration-150 ${
                view === 'magnitude'
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Magnitude
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'timeline'}
              onClick={() => setView('timeline')}
              className={`cursor-pointer rounded px-2.5 py-0.5 text-[11px] font-medium transition-colors duration-150 ${
                view === 'timeline'
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              24h Timeline
            </button>
          </div>
        </div>

        <div className="mt-4 h-[290px] w-full min-w-0">
          {totalEvents === 0 ? (
            <div className="flex h-full items-center justify-center rounded border border-dashed border-zinc-800 text-xs text-zinc-500">
              No events in current filter window
            </div>
          ) : view === 'magnitude' ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={buckets}
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={CHART_COLORS.gridStroke}
                  strokeOpacity={0.5}
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: CHART_COLORS.axisTick, fontSize: 11 }}
                  axisLine={{ stroke: CHART_COLORS.gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: CHART_COLORS.axisTick, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: CHART_COLORS.cursorFill }}
                  content={<MagnitudeTooltip />}
                />
                <Bar dataKey="count" radius={[3, 3, 0, 0]} animationDuration={300}>
                  {buckets.map((bucket) => (
                    <Cell
                      key={bucket.range}
                      fill={SEVERITY_THEME[bucket.severity].hex}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={timeline.map((slot) => ({
                  ...slot,
                  standardCount: Math.max(0, slot.count - slot.unusualCount),
                }))}
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={CHART_COLORS.gridStroke}
                  strokeOpacity={0.5}
                  vertical={false}
                />
                <XAxis
                  dataKey="hourLabel"
                  interval={3}
                  tick={{ fill: CHART_COLORS.axisTick, fontSize: 11 }}
                  axisLine={{ stroke: CHART_COLORS.gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: CHART_COLORS.axisTick, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: CHART_COLORS.cursorFill }}
                  content={<TimelineTooltip />}
                />
                <Bar
                  dataKey="standardCount"
                  stackId="hourly"
                  fill={CHART_COLORS.standardBar}
                  animationDuration={300}
                />
                <Bar
                  dataKey="unusualCount"
                  stackId="hourly"
                  fill={CHART_COLORS.unusualBar}
                  radius={[3, 3, 0, 0]}
                  animationDuration={300}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="mt-3 flex min-h-[24px] flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-2.5 text-[11px] text-zinc-500">
        {view === 'magnitude' ? (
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
        ) : (
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-sky-500" />
              Standard
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-orange-500" />
              Unusual
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
