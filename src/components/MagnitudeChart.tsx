import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { MagnitudeBucket } from '../lib/seismic';

interface MagnitudeChartProps {
  buckets: MagnitudeBucket[];
  totalEvents: number;
}

interface ChartTooltipEntry {
  payload?: MagnitudeBucket;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: ChartTooltipEntry[];
}

function MagnitudeTooltip({ active, payload }: ChartTooltipProps) {
  const bucket = payload?.[0]?.payload;
  if (!active || !bucket) {
    return null;
  }

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-950/95 px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-slate-100">Magnitude {bucket.label}</p>
      <p className="mt-1 text-slate-300 tabular-nums">
        Total events: <span className="font-medium text-sky-300">{bucket.count}</span>
      </p>
      <p className="text-slate-400 tabular-nums">
        Flagged unusual:{' '}
        <span className="font-medium text-orange-300">{bucket.unusualCount}</span>
      </p>
    </div>
  );
}

export function MagnitudeChart({ buckets, totalEvents }: MagnitudeChartProps) {
  return (
    <section
      aria-label="Magnitude distribution"
      className="flex flex-col rounded-xl border border-slate-800/90 bg-slate-900/80 p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold tracking-wide text-slate-200 uppercase">
            Magnitude Distribution
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Count across Richter/moment buckets ({totalEvents} matching events)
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
            No events in current filter window
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={buckets.map((bucket) => ({
                ...bucket,
                standardCount: Math.max(0, bucket.count - bucket.unusualCount),
              }))}
              margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#1e293b"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fill: '#94a3b8', fontSize: 12 }}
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
                content={<MagnitudeTooltip />}
              />
              <Bar
                dataKey="standardCount"
                stackId="mag"
                fill="#0ea5e9"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="unusualCount"
                stackId="mag"
                fill="#f97316"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
