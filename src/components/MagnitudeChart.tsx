import { useState } from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  ReferenceArea,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import type { EarthquakeEvent } from '../api/types';
import { ANOMALY_THRESHOLDS, type AnomalyReason } from '../lib/constants';
import { formatDepth, formatMagnitude } from '../lib/format';
import {
  classifySeverity,
  type HourlyActivityPoint,
  type MagnitudeBucket,
} from '../lib/seismic';
import { CHART_COLORS, SEVERITY_THEME } from '../lib/theme';

interface MagnitudeChartProps {
  events: EarthquakeEvent[];
  buckets: MagnitudeBucket[];
  timeline: HourlyActivityPoint[];
  anomalyMap: Record<string, AnomalyReason[]>;
  onSelectEvent: (eventId: string) => void;
}

type ChartView = 'magnitude' | 'timeline' | 'depth';

interface ScatterPoint {
  id: string;
  depthKm: number;
  magnitude: number;
  place: string;
  color: string;
  isUnusual: boolean;
}

interface MagnitudeTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: MagnitudeBucket }>;
  totalEvents: number;
}

interface TimelineTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: HourlyActivityPoint }>;
}

interface DepthTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: ScatterPoint }>;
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

function DepthTooltip({ active, payload }: DepthTooltipProps) {
  const point = payload?.[0]?.payload;
  if (!active || !point) {
    return null;
  }

  return (
    <div className="max-w-xs rounded-md border border-zinc-700/90 bg-zinc-950/95 px-3 py-2 text-xs shadow-xl">
      <p className="truncate font-medium text-zinc-100">{point.place}</p>
      <div className="font-mono-num mt-1.5 space-y-0.5 text-zinc-400">
        <p>
          Magnitude:{' '}
          <span className="font-medium text-zinc-100">
            M {formatMagnitude(point.magnitude)}
          </span>
        </p>
        <p>
          Depth:{' '}
          <span className="font-medium text-zinc-200">
            {formatDepth(point.depthKm)}
          </span>
        </p>
      </div>
    </div>
  );
}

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

  const scatterData: ScatterPoint[] = events
    .filter((item): item is EarthquakeEvent & { magnitude: number } =>
      item.magnitude !== null && Number.isFinite(item.depthKm),
    )
    .map((item) => {
      const severity = classifySeverity(item.magnitude);
      return {
        id: item.id,
        depthKm: Math.max(0, Number(item.depthKm.toFixed(1))),
        magnitude: Number(item.magnitude.toFixed(2)),
        place: item.place,
        color: SEVERITY_THEME[severity].hex,
        isUnusual: Boolean(anomalyMap[item.id]?.length),
      };
    });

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
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={buckets}
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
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
                      <stop offset="100%" stopColor={theme.hex} stopOpacity={0.45} />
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
                  {buckets.map((bucket) => (
                    <Cell
                      key={bucket.range}
                      fill={`url(#mag-grad-${bucket.severity})`}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : view === 'timeline' ? (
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
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={CHART_COLORS.gridStroke}
                  strokeOpacity={0.5}
                />
                <XAxis
                  type="number"
                  dataKey="depthKm"
                  name="Depth"
                  unit=" km"
                  tick={{ fill: CHART_COLORS.axisTick, fontSize: 11 }}
                  axisLine={{ stroke: CHART_COLORS.gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  type="number"
                  dataKey="magnitude"
                  name="Magnitude"
                  tick={{ fill: CHART_COLORS.axisTick, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <ZAxis range={[36, 120]} />
                <ReferenceArea
                  x1={0}
                  x2={ANOMALY_THRESHOLDS.shallowDepthKm}
                  fill={CHART_COLORS.shallowZoneFill}
                  stroke={CHART_COLORS.shallowZoneStroke}
                  strokeDasharray="3 3"
                />
                <Tooltip
                  cursor={{ stroke: CHART_COLORS.gridStroke, strokeDasharray: '3 3' }}
                  content={<DepthTooltip />}
                />
                <Scatter
                  data={scatterData}
                  animationDuration={420}
                  className="cursor-pointer"
                  onClick={(item) => {
                    const payload =
                      item && typeof item === 'object' && 'payload' in item
                        ? (item.payload as ScatterPoint | undefined)
                        : undefined;
                    if (payload?.id) {
                      onSelectEvent(payload.id);
                    }
                  }}
                >
                  {scatterData.map((point) => (
                    <Cell
                      key={point.id}
                      fill={point.color}
                      fillOpacity={point.isUnusual ? 0.95 : 0.65}
                      stroke={point.isUnusual ? '#f4f4f5' : 'none'}
                      strokeWidth={point.isUnusual ? 1 : 0}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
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
