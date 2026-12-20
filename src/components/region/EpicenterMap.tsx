import { Minus, Plus, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MAP_PRESETS } from '../../config/seismic';
import { ANOMALY_THEME, SEVERITY_THEME } from '../../config/theme';
import { ANOMALY_THRESHOLDS, SEVERITY_LEVEL, UI_LIMITS } from '../../constants';
import { classifySeverity } from '../../lib/anomalies';
import { formatDepth, formatMagnitude, formatTimeAgo } from '../../lib/format';
import { buildWorldMap } from '../../lib/geo';
import type {
  AnomalyReason,
  EarthquakeEvent,
  MapPresetId,
} from '../../types/earthquake';

interface EpicenterMapProps {
  events: EarthquakeEvent[];
  anomalyMap: Record<string, AnomalyReason[]>;
  preset: MapPresetId;
  onPresetChange: (preset: MapPresetId) => void;
  onSelectEvent: (eventId: string) => void;
}

type MapLayerMode = 'all' | 'significant' | 'flagged';

const { width: SVG_WIDTH, height: SVG_HEIGHT } = UI_LIMITS.mapViewport;
const ZOOM_STEPS = UI_LIMITS.mapZoomSteps;

const LEGEND_TIERS = [
  SEVERITY_LEVEL.MINOR,
  SEVERITY_LEVEL.LIGHT,
  SEVERITY_LEVEL.MODERATE,
  SEVERITY_LEVEL.STRONG,
  SEVERITY_LEVEL.MAJOR,
] as const;

function findPeakEventId(events: EarthquakeEvent[]): string | null {
  let peakId: string | null = null;
  let peakMag = -Infinity;

  for (const item of events) {
    if (item.magnitude !== null && item.magnitude > peakMag) {
      peakMag = item.magnitude;
      peakId = item.id;
    }
  }

  return peakId;
}

export function EpicenterMap({
  events,
  anomalyMap,
  preset,
  onPresetChange,
  onSelectEvent,
}: EpicenterMapProps) {
  const [hoveredEvent, setHoveredEvent] = useState<EarthquakeEvent | null>(null);
  const [zoomIndex, setZoomIndex] = useState<number>(0);
  const [layerMode, setLayerMode] = useState<MapLayerMode>('all');

  const zoomMultiplier = ZOOM_STEPS[zoomIndex] ?? 1;
  const worldMap = useMemo(
    () => buildWorldMap(preset, zoomMultiplier),
    [preset, zoomMultiplier],
  );

  const layerFilteredEvents = useMemo(() => {
    const filtered = events.filter((event) => {
      if (layerMode === 'significant') {
        return (
          event.magnitude !== null &&
          event.magnitude >= ANOMALY_THRESHOLDS.lightMagnitude
        );
      }
      if (layerMode === 'flagged') {
        return Boolean(anomalyMap[event.id]?.length);
      }
      return true;
    });
    return filtered.sort(
      (a, b) => (a.magnitude ?? -Infinity) - (b.magnitude ?? -Infinity),
    );
  }, [events, anomalyMap, layerMode]);

  const peakEventId = findPeakEventId(layerFilteredEvents);
  const hoveredReasons = hoveredEvent ? (anomalyMap[hoveredEvent.id] ?? []) : [];

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 px-4 py-2.5">
        <div
          className="inline-flex h-7 items-center rounded-md border border-zinc-800 bg-[#09090b] p-0.5"
          role="tablist"
          aria-label="Map projection focus"
        >
          {MAP_PRESETS.map((item) => {
            const active = item.id === preset;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  onPresetChange(item.id);
                  setZoomIndex(0);
                }}
                className={`h-full cursor-pointer rounded px-2.5 text-[11px] font-medium transition-colors duration-150 ${
                  active
                    ? 'bg-zinc-800 text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex h-7 items-center rounded-md border border-zinc-800 bg-[#09090b] p-0.5"
            role="tablist"
            aria-label="Map event layer"
          >
            {(
              [
                ['all', `All (${events.length})`],
                ['significant', `M${ANOMALY_THRESHOLDS.lightMagnitude}+`],
                ['flagged', 'Flagged'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={layerMode === key}
                onClick={() => setLayerMode(key)}
                className={`h-full cursor-pointer rounded px-2 text-[11px] font-medium transition-colors duration-150 ${
                  layerMode === key
                    ? 'bg-zinc-800 text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="inline-flex h-7 items-center rounded-md border border-zinc-800 bg-[#09090b] p-0.5">
            <button
              type="button"
              aria-label="Zoom out map"
              disabled={zoomIndex === 0}
              onClick={() => setZoomIndex((idx) => Math.max(0, idx - 1))}
              className="flex h-full w-6 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Minus className="h-3 w-3" aria-hidden="true" />
            </button>
            <span className="font-mono-num px-1.5 text-[10px] text-zinc-400">
              {zoomMultiplier.toFixed(1)}x
            </span>
            <button
              type="button"
              aria-label="Zoom in map"
              disabled={zoomIndex >= ZOOM_STEPS.length - 1}
              onClick={() =>
                setZoomIndex((idx) => Math.min(ZOOM_STEPS.length - 1, idx + 1))
              }
              className="flex h-full w-6 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
            </button>
            {(zoomIndex > 0 || preset !== MAP_PRESETS[0]?.id) && (
              <button
                type="button"
                aria-label="Reset map view"
                onClick={() => {
                  onPresetChange(MAP_PRESETS[0]?.id ?? preset);
                  setZoomIndex(0);
                }}
                className="flex h-full w-6 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="relative bg-[#07080b] p-3">
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="aspect-[720/340] w-full"
          role="img"
          aria-label="Natural Earth seismic epicenter map"
        >
          <defs>
            <radialGradient id="globe-ocean-grad" cx="50%" cy="45%" r="62%">
              <stop offset="0%" stopColor="#121a2b" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#08090c" stopOpacity="0.98" />
            </radialGradient>
            <clipPath id="globe-sphere-clip">
              <path d={worldMap.spherePath} />
            </clipPath>
          </defs>

          <path
            d={worldMap.spherePath}
            fill="url(#globe-ocean-grad)"
            stroke="#27272a"
            strokeWidth="1"
          />

          <g clipPath="url(#globe-sphere-clip)">
            <path
              d={worldMap.graticulePath}
              fill="none"
              stroke="#181922"
              strokeWidth="0.5"
            />
            <path
              d={worldMap.landPath}
              fill="#1c1e26"
              stroke="#3a3e4f"
              strokeWidth="0.7"
            />
            <path
              d={worldMap.bordersPath}
              fill="none"
              stroke="#2a2d3a"
              strokeWidth="0.4"
            />

            {layerFilteredEvents.map((event) => {
              const point = worldMap.projectPoint(
                event.longitude,
                event.latitude,
              );
              if (!point) {
                return null;
              }
              const isUnusual = Boolean(anomalyMap[event.id]?.length);
              const isPeak = event.id === peakEventId;
              const isHovered = hoveredEvent?.id === event.id;
              const severity = classifySeverity(event.magnitude);
              const color = SEVERITY_THEME[severity].hex;
              const mag = event.magnitude ?? 1;
              const radius = Math.max(2.2, Math.min(8.5, mag * 1.25));
              const isMinor = severity === SEVERITY_LEVEL.MINOR;
              const label = `M${formatMagnitude(event.magnitude)} ${event.place}`;

              return (
                <g key={event.id}>
                  {isPeak && (
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={radius + 3.4}
                      fill="none"
                      stroke={color}
                      strokeWidth={1.2}
                      className="animate-radar-ping pointer-events-none"
                    />
                  )}
                  {isUnusual && !isPeak && (
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={radius + 2.4}
                      fill="none"
                      stroke={color}
                      strokeOpacity={0.45}
                      strokeWidth={0.8}
                      className="pointer-events-none"
                    />
                  )}
                  <a
                    href={`#event-${event.id}`}
                    aria-label={label}
                    className="cursor-pointer focus:outline-none"
                    onMouseEnter={() => setHoveredEvent(event)}
                    onMouseLeave={() => setHoveredEvent(null)}
                    onFocus={() => setHoveredEvent(event)}
                    onBlur={() => setHoveredEvent(null)}
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectEvent(event.id);
                    }}
                  >
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={isHovered ? radius + 1.6 : radius}
                      fill={color}
                      fillOpacity={
                        isHovered
                          ? 1
                          : isUnusual
                            ? 0.95
                            : isMinor
                              ? 0.48
                              : 0.88
                      }
                      stroke={
                        isHovered ? '#ffffff' : isUnusual ? '#f4f4f5' : '#09090b'
                      }
                      strokeWidth={isHovered ? 1.2 : isUnusual ? 0.65 : 0.4}
                      className="transition-all duration-150"
                    >
                      <title>{label}</title>
                    </circle>
                  </a>
                </g>
              );
            })}
          </g>

          <path
            d={worldMap.spherePath}
            fill="none"
            stroke="#27272a"
            strokeWidth="1"
            className="pointer-events-none"
          />
        </svg>

        {hoveredEvent && (
          <div className="animate-fade-in pointer-events-none absolute bottom-3 left-3 max-w-xs rounded-md border border-zinc-700/80 bg-zinc-950/90 px-3 py-2 text-xs shadow-xl backdrop-blur-md">
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  SEVERITY_THEME[classifySeverity(hoveredEvent.magnitude)].dotClass
                }`}
              />
              <span className="font-mono-num font-semibold text-zinc-100">
                M {formatMagnitude(hoveredEvent.magnitude)}
              </span>
              <span className="truncate font-medium text-zinc-200">
                {hoveredEvent.place}
              </span>
            </div>
            <div className="font-mono-num mt-1 text-[11px] text-zinc-400">
              {formatDepth(hoveredEvent.depthKm)} depth ·{' '}
              {hoveredEvent.latitude.toFixed(2)}°,{' '}
              {hoveredEvent.longitude.toFixed(2)}° ·{' '}
              {formatTimeAgo(hoveredEvent.time)}
            </div>
            {hoveredReasons.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {hoveredReasons.map((reason) => (
                  <span
                    key={reason}
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${ANOMALY_THEME[reason].badgeClass}`}
                  >
                    {ANOMALY_THEME[reason].label}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-2 text-[11px] text-zinc-500">
          <div className="flex flex-wrap items-center gap-3">
            {LEGEND_TIERS.map((tier) => (
              <span key={tier} className="flex items-center gap-1.5">
                <span
                  className={`h-2 w-2 rounded-full ${SEVERITY_THEME[tier].dotClass}`}
                />
                {SEVERITY_THEME[tier].rangeLabel}
              </span>
            ))}
          </div>
          <span>Click epicenter to inspect · beacon = peak quake</span>
        </div>
      </div>
    </div>
  );
}
