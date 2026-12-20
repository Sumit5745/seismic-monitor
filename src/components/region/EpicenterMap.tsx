import { useState } from 'react';
import { UI_LIMITS } from '../../config/seismic';
import { CHART_COLORS, SEVERITY_THEME } from '../../config/theme';
import { classifySeverity } from '../../lib/anomalies';
import { formatDepth, formatMagnitude, formatTimeAgo } from '../../lib/format';
import type { AnomalyReason, EarthquakeEvent } from '../../types/earthquake';

interface EpicenterMapProps {
  events: EarthquakeEvent[];
  anomalyMap: Record<string, AnomalyReason[]>;
  onSelectEvent: (eventId: string) => void;
}

const { width: SVG_WIDTH, height: SVG_HEIGHT } = UI_LIMITS.mapViewport;

function projectLonLat(lon: number, lat: number): { x: number; y: number } {
  const clampedLon = Math.max(-180, Math.min(180, lon));
  const clampedLat = Math.max(-85, Math.min(85, lat));
  return {
    x: ((clampedLon + 180) / 360) * SVG_WIDTH,
    y: ((90 - clampedLat) / 180) * SVG_HEIGHT,
  };
}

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
  onSelectEvent,
}: EpicenterMapProps) {
  const [hoveredEvent, setHoveredEvent] = useState<EarthquakeEvent | null>(null);
  const peakEventId = findPeakEventId(events);

  return (
    <div className="mt-4 overflow-hidden rounded-md border border-zinc-800/80 bg-[#09090b] p-2">
      <svg
        viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
        className="h-[132px] w-full"
        role="img"
        aria-label="Equirectangular epicenter scatter plot"
      >
        <line
          x1="0"
          y1={SVG_HEIGHT / 2}
          x2={SVG_WIDTH}
          y2={SVG_HEIGHT / 2}
          stroke={CHART_COLORS.gridStroke}
          strokeWidth="0.6"
        />
        <line
          x1={SVG_WIDTH / 2}
          y1="0"
          x2={SVG_WIDTH / 2}
          y2={SVG_HEIGHT}
          stroke={CHART_COLORS.gridStroke}
          strokeWidth="0.6"
        />
        {[0.25, 0.75].map((ratio) => (
          <g key={ratio}>
            <line
              x1="0"
              y1={SVG_HEIGHT * ratio}
              x2={SVG_WIDTH}
              y2={SVG_HEIGHT * ratio}
              stroke="#18181b"
              strokeWidth="0.5"
              strokeDasharray="2 2"
            />
            <line
              x1={SVG_WIDTH * ratio}
              y1="0"
              x2={SVG_WIDTH * ratio}
              y2={SVG_HEIGHT}
              stroke="#18181b"
              strokeWidth="0.5"
              strokeDasharray="2 2"
            />
          </g>
        ))}

        {events.map((event) => {
          const { x, y } = projectLonLat(event.longitude, event.latitude);
          const isUnusual = Boolean(anomalyMap[event.id]?.length);
          const isPeak = event.id === peakEventId;
          const isHovered = hoveredEvent?.id === event.id;
          const severity = classifySeverity(event.magnitude);
          const color = SEVERITY_THEME[severity].hex;
          const mag = event.magnitude ?? 1;
          const radius = Math.max(1.6, Math.min(6.2, mag * 0.95));
          const label = `M${formatMagnitude(event.magnitude)} ${event.place}`;

          return (
            <g key={event.id}>
              {isPeak && (
                <circle
                  cx={x}
                  cy={y}
                  r={radius + 2.5}
                  fill="none"
                  stroke={color}
                  strokeWidth={0.9}
                  className="animate-radar-ping pointer-events-none"
                />
              )}
              {isUnusual && !isPeak && (
                <circle
                  cx={x}
                  cy={y}
                  r={radius + 2}
                  fill="none"
                  stroke={color}
                  strokeOpacity={0.35}
                  strokeWidth={0.7}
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
                  cx={x}
                  cy={y}
                  r={isHovered ? radius + 1.2 : radius}
                  fill={color}
                  fillOpacity={isUnusual || isHovered ? 0.95 : 0.6}
                  stroke={isHovered ? '#ffffff' : isUnusual ? '#f4f4f5' : 'none'}
                  strokeWidth={isHovered ? 0.85 : isUnusual ? 0.5 : 0}
                  className="transition-all duration-150"
                >
                  <title>{label}</title>
                </circle>
              </a>
            </g>
          );
        })}
      </svg>

      <div className="mt-1.5 flex min-h-[18px] items-center justify-between border-t border-zinc-800/80 pt-1 text-[11px] text-zinc-500">
        {hoveredEvent ? (
          <div className="flex items-center gap-2 truncate">
            <span className="font-mono-num font-semibold text-zinc-100">
              M {formatMagnitude(hoveredEvent.magnitude)}
            </span>
            <span className="truncate text-zinc-300">{hoveredEvent.place}</span>
            <span className="font-mono-num shrink-0">
              {formatDepth(hoveredEvent.depthKm)} · {formatTimeAgo(hoveredEvent.time)}
            </span>
          </div>
        ) : (
          <>
            <span>180°W – 180°E</span>
            <span>Pulsing beacon = peak magnitude</span>
          </>
        )}
      </div>
    </div>
  );
}
