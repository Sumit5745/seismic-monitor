import {
  CartesianGrid,
  Cell,
  ReferenceArea,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { ANOMALY_THRESHOLDS } from '../../config/seismic';
import { CHART_COLORS, SEVERITY_THEME } from '../../config/theme';
import { classifySeverity } from '../../lib/anomalies';
import { formatDepth, formatMagnitude } from '../../lib/format';
import type { AnomalyReason, EarthquakeEvent } from '../../types/earthquake';

interface DepthScatterViewProps {
  events: EarthquakeEvent[];
  anomalyMap: Record<string, AnomalyReason[]>;
  onSelectEvent: (eventId: string) => void;
}

interface ScatterPoint {
  id: string;
  depthKm: number;
  magnitude: number;
  place: string;
  color: string;
  isUnusual: boolean;
}

interface DepthTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: ScatterPoint }>;
}

function isScatterPoint(value: unknown): value is ScatterPoint {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'depthKm' in value &&
    typeof value.depthKm === 'number' &&
    'magnitude' in value &&
    typeof value.magnitude === 'number'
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

export function DepthScatterView({
  events,
  anomalyMap,
  onSelectEvent,
}: DepthScatterViewProps) {
  const scatterData: ScatterPoint[] = events
    .filter(
      (item): item is EarthquakeEvent & { magnitude: number } =>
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

  return (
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
            if (
              item &&
              typeof item === 'object' &&
              'payload' in item &&
              isScatterPoint(item.payload)
            ) {
              onSelectEvent(item.payload.id);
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
  );
}
