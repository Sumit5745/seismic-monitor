import { useMemo, useState } from 'react';
import { MAP_PRESETS } from '../../config/seismic';
import { SEVERITY_THEME } from '../../config/theme';
import { SEVERITY_LEVEL, UI_LIMITS } from '../../constants';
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

const { width: SVG_WIDTH, height: SVG_HEIGHT } = UI_LIMITS.mapViewport;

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
  const worldMap = useMemo(() => buildWorldMap(preset), [preset]);
  const peakEventId = findPeakEventId(events);

  const orderedEvents = useMemo(
    () =>
      [...events].sort(
        (a, b) => (a.magnitude ?? -Infinity) - (b.magnitude ?? -Infinity),
      ),
    [events],
  );

  return (
    <div className="mt-3 overflow-hidden rounded-md border border-zinc-800/80 bg-[#07080b] p-2.5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div
          className="inline-flex items-center rounded border border-zinc-800/90 bg-[#0c0c10] p-0.5"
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
                onClick={() => onPresetChange(item.id)}
                className={`cursor-pointer rounded px-2 py-0.5 text-[10px] font-medium transition-colors duration-150 ${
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
        <span className="font-mono-num text-[10px] text-zinc-500">
          Natural Earth · {events.length} plotted
        </span>
      </div>

      <svg
        viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
        className="aspect-[560/270] w-full"
        role="img"
        aria-label="Natural Earth seismic epicenter map"
      >
        <defs>
          <radialGradient id="globe-ocean-grad" cx="50%" cy="45%" r="60%">
            <stop offset="0%" stopColor="#111827" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#09090b" stopOpacity="0.98" />
          </radialGradient>
          <clipPath id="globe-sphere-clip">
            <path d={worldMap.spherePath} />
          </clipPath>
        </defs>

        <path
          d={worldMap.spherePath}
          fill="url(#globe-ocean-grad)"
          stroke="#27272a"
          strokeWidth="0.9"
        />

        <g clipPath="url(#globe-sphere-clip)">
          <path
            d={worldMap.graticulePath}
            fill="none"
            stroke="#18181f"
            strokeWidth="0.45"
          />
          <path
            d={worldMap.landPath}
            fill="#1c1e26"
            stroke="#363948"
            strokeWidth="0.65"
          />
          <path
            d={worldMap.bordersPath}
            fill="none"
            stroke="#272935"
            strokeWidth="0.35"
          />

          {orderedEvents.map((event) => {
            const point = worldMap.projectPoint(event.longitude, event.latitude);
            if (!point) {
              return null;
            }
            const isUnusual = Boolean(anomalyMap[event.id]?.length);
            const isPeak = event.id === peakEventId;
            const isHovered = hoveredEvent?.id === event.id;
            const severity = classifySeverity(event.magnitude);
            const color = SEVERITY_THEME[severity].hex;
            const mag = event.magnitude ?? 1;
            const radius = Math.max(2, Math.min(7.5, mag * 1.15));
            const isMinor = severity === SEVERITY_LEVEL.MINOR;
            const label = `M${formatMagnitude(event.magnitude)} ${event.place}`;

            return (
              <g key={event.id}>
                {isPeak && (
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={radius + 3}
                    fill="none"
                    stroke={color}
                    strokeWidth={1.1}
                    className="animate-radar-ping pointer-events-none"
                  />
                )}
                {isUnusual && !isPeak && (
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={radius + 2.2}
                    fill="none"
                    stroke={color}
                    strokeOpacity={0.4}
                    strokeWidth={0.75}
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
                    r={isHovered ? radius + 1.4 : radius}
                    fill={color}
                    fillOpacity={
                      isHovered
                        ? 1
                        : isUnusual
                          ? 0.94
                          : isMinor
                            ? 0.45
                            : 0.85
                    }
                    stroke={isHovered ? '#ffffff' : isUnusual ? '#f4f4f5' : '#09090b'}
                    strokeWidth={isHovered ? 1.1 : isUnusual ? 0.6 : 0.35}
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
          strokeWidth="0.9"
          className="pointer-events-none"
        />
      </svg>

      <div className="mt-2 flex min-h-[18px] items-center justify-between border-t border-zinc-800/80 pt-1.5 text-[11px] text-zinc-500">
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
            <span>Hover or tab any epicenter to inspect</span>
            <span>Beacon = peak magnitude</span>
          </>
        )}
      </div>
    </div>
  );
}
