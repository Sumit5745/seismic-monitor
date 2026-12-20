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
import type { MagnitudeBucket } from '../lib/seismic';
import { SEVERITY_META } from '../lib/severity';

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

  const meta = SEVERITY_META[bucket.severity];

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

const LEGEND_LEVELS = ['minor', 'light', 'moderate', 'strong'] as const;

export function MagnitudeChart({ buckets, totalEvents }: MagnitudeChartProps) {
  return (
    <section
      aria-label="Magnitude distribution"
      className="flex flex-col rounded-lg border border-zinc-800/90 bg-[#111114] p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-xs font-semibold tracking-wide text-zinc-200 uppercase">
            Magnitude Distribution
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            {totalEvents} matching events across severity bands
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-zinc-400">
          {LEGEND_LEVELS.map((level) => (
            <span key={level} className="flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${SEVERITY_META[level].dotClass}`}
              />
              {SEVERITY_META[level].label}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-4 h-56 w-full min-w-0">
        {totalEvents === 0 ? (
          <div className="flex h-full items-center justify-center rounded border border-dashed border-zinc-800 text-xs text-zinc-500">
            No events in current filter window
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={buckets}
              margin={{ top: 6, right: 6, left: -20, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#27272a"
                strokeOpacity={0.5}
                vertical={false}
              />
              <XAxis
                dataKey="label"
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
                content={<MagnitudeTooltip />}
              />
              <Bar
                dataKey="count"
                radius={[3, 3, 0, 0]}
                animationDuration={350}
              >
                {buckets.map((bucket) => (
                  <Cell
                    key={bucket.range}
                    fill={SEVERITY_META[bucket.severity].hex}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
