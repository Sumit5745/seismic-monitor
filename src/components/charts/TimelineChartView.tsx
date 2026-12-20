import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHART_COLORS } from '../../config/theme';
import type { HourlyActivityPoint } from '../../types/earthquake';

interface TimelineChartViewProps {
  timeline: HourlyActivityPoint[];
}

interface TimelineTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: HourlyActivityPoint }>;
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
          Total: <span className="font-medium text-sky-300">{point.count}</span>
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

export function TimelineChartView({ timeline }: TimelineChartViewProps) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart
        data={timeline}
        margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
      >
        <defs>
          <linearGradient id="timeline-area-grad" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor={CHART_COLORS.standardBar}
              stopOpacity={0.32}
            />
            <stop
              offset="100%"
              stopColor={CHART_COLORS.standardBar}
              stopOpacity={0.02}
            />
          </linearGradient>
        </defs>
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
          cursor={{ stroke: CHART_COLORS.gridStroke, strokeDasharray: '3 3' }}
          content={<TimelineTooltip />}
        />
        <Area
          type="monotone"
          dataKey="count"
          stroke={CHART_COLORS.standardBar}
          strokeWidth={2}
          fill="url(#timeline-area-grad)"
          animationDuration={450}
          animationEasing="ease-out"
        />
        <Bar
          dataKey="unusualCount"
          barSize={10}
          fill={CHART_COLORS.unusualBar}
          radius={[3, 3, 0, 0]}
          animationDuration={450}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
