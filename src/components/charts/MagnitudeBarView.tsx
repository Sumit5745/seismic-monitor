import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHART_COLORS, SEVERITY_THEME } from '../../config/theme';
import type { MagnitudeBucket } from '../../types/earthquake';

interface MagnitudeBarViewProps {
  buckets: MagnitudeBucket[];
  totalEvents: number;
}

interface MagnitudeTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: MagnitudeBucket }>;
  totalEvents: number;
}

function MagnitudeTooltip({
  active,
  payload,
  totalEvents,
}: MagnitudeTooltipProps) {
  const bucket = payload?.[0]?.payload;
  if (!active || !bucket) {
    return null;
  }

  const meta = SEVERITY_THEME[bucket.severity];
  const sharePct = totalEvents > 0 ? (bucket.count / totalEvents) * 100 : 0;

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
          Events:{' '}
          <span className="font-medium text-zinc-100">
            {bucket.count} ({sharePct.toFixed(0)}%)
          </span>
        </p>
        <p>
          Unusual:{' '}
          <span className="font-medium text-orange-300">{bucket.unusualCount}</span>
        </p>
      </div>
    </div>
  );
}

export function MagnitudeBarView({
  buckets,
  totalEvents,
}: MagnitudeBarViewProps) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={buckets}
        barCategoryGap="20%"
        margin={{ top: 22, right: 8, left: -18, bottom: 0 }}
      >
        <defs>
          {Object.entries(SEVERITY_THEME).map(([key, theme]) => (
            <linearGradient
              key={key}
              id={`mag-grad-${key}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor={theme.hex} stopOpacity={0.95} />
              <stop offset="100%" stopColor={theme.hex} stopOpacity={0.62} />
            </linearGradient>
          ))}
        </defs>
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
          domain={[0, (dataMax: number) => Math.max(4, Math.ceil(dataMax * 1.18))]}
          tick={{ fill: CHART_COLORS.axisTick, fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          cursor={{ fill: CHART_COLORS.cursorFill }}
          content={<MagnitudeTooltip totalEvents={totalEvents} />}
        />
        <Bar
          dataKey="count"
          radius={[4, 4, 0, 0]}
          animationDuration={420}
          animationEasing="ease-out"
        >
          <LabelList
            dataKey="count"
            position="top"
            offset={6}
            fill="#a1a1aa"
            fontSize={11}
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          />
          {buckets.map((bucket) => (
            <Cell
              key={bucket.range}
              fill={`url(#mag-grad-${bucket.severity})`}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
