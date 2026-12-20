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
    <div className="rounded-lg border border-slate-700 bg-slate-950/95 px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-slate-100">Hour starting {point.hourLabel}</p>
      <p className="mt-1 text-slate-300 tabular-nums">
        Events: <span className="font-medium text-sky-300">{point.count}</span>
      </p>
      <p className="text-slate-400 tabular-nums">
        Unusual:{' '}
        <span className="font-medium text-orange-300">{point.unusualCount}</span>
      </p>
      {point.count > 0 && (
        <p className="text-slate-400 tabular-nums">
          Peak magnitude:{' '}
          <span className="font-medium text-slate-200">
            M {point.maxMagnitude.toFixed(1)}
          </span>
        </p>
      )}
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
      className="flex flex-col rounded-xl border border-slate-800/90 bg-slate-900/80 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold tracking-wide text-slate-200 uppercase">
            24h Activity Timeline
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Hourly event cadence and unusual spikes
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" />
            Standard
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-orange-500" />
            Unusual
          </span>
        </div>
      </div>

      <div className="mt-4 h-64 w-full min-w-0">
        {totalEvents === 0 ? (
          <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-800 text-sm text-slate-500">
            No hourly activity for current filters
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={timeline.map((slot) => ({
                ...slot,
                standardCount: Math.max(0, slot.count - slot.unusualCount),
              }))}
              margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#1e293b"
                vertical={false}
              />
              <XAxis
                dataKey="hourLabel"
                interval={3}
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={{ stroke: '#334155' }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: '#94a3b8', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                content={<TimelineTooltip />}
              />
              <Bar dataKey="standardCount" stackId="hourly" fill="#0ea5e9" />
              <Bar
                dataKey="unusualCount"
                stackId="hourly"
                fill="#f97316"
                radius={[3, 3, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
