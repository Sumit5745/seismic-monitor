import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { HourlyActivityPoint } from '../lib/seismic';

interface ActivityTimelineChartProps {
  timeline: HourlyActivityPoint[];
  totalEvents: number;
}

interface TimelineTooltipEntry {
  payload?: HourlyActivityPoint;
}

interface TimelineTooltipProps {
  active?: boolean;
  payload?: TimelineTooltipEntry[];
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

export function ActivityTimelineChart({
  timeline,
  totalEvents,
}: ActivityTimelineChartProps) {
  return (
    <section
      aria-label="24-hour hourly seismic activity"
      className="flex flex-col rounded-lg border border-zinc-800/90 bg-[#111114] p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-xs font-semibold tracking-wide text-zinc-200 uppercase">
            24h Activity Cadence
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Hourly frequency and flagged anomaly bursts
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-zinc-400">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-sky-500" />
            Standard
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-orange-500" />
            Unusual
          </span>
        </div>
      </div>

      <div className="mt-4 h-56 w-full min-w-0">
        {totalEvents === 0 ? (
          <div className="flex h-full items-center justify-center rounded border border-dashed border-zinc-800 text-xs text-zinc-500">
            No hourly activity for current filters
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={timeline.map((slot) => ({
                ...slot,
                standardCount: Math.max(0, slot.count - slot.unusualCount),
              }))}
              margin={{ top: 6, right: 6, left: -20, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#27272a"
                strokeOpacity={0.5}
                vertical={false}
              />
              <XAxis
                dataKey="hourLabel"
                interval={3}
                tick={{ fill: '#71717a', fontSize: 11 }}
                axisLine={{ stroke: '#27272a' }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: '#71717a', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
                content={<TimelineTooltip />}
              />
              <Bar
                dataKey="standardCount"
                stackId="hourly"
                fill="#0ea5e9"
                animationDuration={350}
              />
              <Bar
                dataKey="unusualCount"
                stackId="hourly"
                fill="#f97316"
                radius={[3, 3, 0, 0]}
                animationDuration={350}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
