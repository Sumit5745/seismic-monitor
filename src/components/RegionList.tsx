import { Globe2 } from 'lucide-react';
import { useState } from 'react';
import type { EarthquakeEvent } from '../api/types';
import { UI_LIMITS, type AnomalyReason } from '../lib/constants';
import { formatDepth, formatMagnitude, formatTimeAgo } from '../lib/format';
import { classifySeverity, type RegionSummary } from '../lib/seismic';
import { CHART_COLORS, SEVERITY_THEME } from '../lib/theme';

interface RegionListProps {
  events: EarthquakeEvent[];
  regions: RegionSummary[];
  anomalyMap: Record<string, AnomalyReason[]>;
  activeRegionQuery: string;
  onSelectRegion: (region: string) => void;
  onSelectEvent: (eventId: string) => void;
}

const SVG_WIDTH = 360;
const SVG_HEIGHT = 150;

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

export function RegionList({
  events,
  regions,
  anomalyMap,
  activeRegionQuery,
  onSelectRegion,
  onSelectEvent,
}: RegionListProps) {
  const [hoveredEvent, setHoveredEvent] = useState<EarthquakeEvent | null>(null);
  const topRegions = regions.slice(0, UI_LIMITS.topRegionsShown);
  const normalizedQuery = activeRegionQuery.trim().toLowerCase();
  const peakEventId = findPeakEventId(events);

  return (
    <section
      aria-label="Regional breakdown"
      className="flex h-full flex-col justify-between rounded-lg border border-zinc-800/90 bg-[#111114] p-4"
    >
      <div>
        <div className="flex min-h-[2.5rem] items-start justify-between gap-3">
          <div>
            <h2 className="text-xs font-semibold tracking-wide text-zinc-200 uppercase">
              Regional Breakdown
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Coordinate scatter and top seismic zones (click to filter)
            </p>
          </div>
          <Globe2 className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
        </div>

        <div className="mt-4 overflow-hidden rounded-md border border-zinc-800/80 bg-[#09090b] p-2">
          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="h-[132px] w-full"
            role="img"
            aria-label="Equirectangular epicenter scatter plot"
          >
            <line x1="0" y1="75" x2={SVG_WIDTH} y2="75" stroke="#27272a" strokeWidth="0.6" />
            <line x1="180" y1="0" x2="180" y2={SVG_HEIGHT} stroke="#27272a" strokeWidth="0.6" />
            <line x1="0" y1="37.5" x2={SVG_WIDTH} y2="37.5" stroke="#18181b" strokeWidth="0.5" strokeDasharray="2 2" />
            <line x1="0" y1="112.5" x2={SVG_WIDTH} y2="112.5" stroke="#18181b" strokeWidth="0.5" strokeDasharray="2 2" />
            <line x1="90" y1="0" x2="90" y2={SVG_HEIGHT} stroke="#18181b" strokeWidth="0.5" strokeDasharray="2 2" />
            <line x1="270" y1="0" x2="270" y2={SVG_HEIGHT} stroke="#18181b" strokeWidth="0.5" strokeDasharray="2 2" />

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

        <div className="mt-2.5 space-y-1">
          {topRegions.length === 0 ? (
            <div className="flex h-24 items-center justify-center text-xs text-zinc-500">
              No regions match current filters
            </div>
          ) : (
            topRegions.map((item) => {
              const isSelected =
                normalizedQuery.length > 0 &&
                item.region.toLowerCase() === normalizedQuery;
              const maxSeverity = classifySeverity(item.maxMagnitude);
              const severityTheme = SEVERITY_THEME[maxSeverity];

              return (
                <button
                  key={item.region}
                  type="button"
                  aria-label={`Filter by ${item.region}, ${item.count} events, max magnitude ${formatMagnitude(item.maxMagnitude)}`}
                  onClick={() => onSelectRegion(isSelected ? '' : item.region)}
                  className={`group flex w-full cursor-pointer items-center justify-between gap-3 rounded-md border px-2 py-1 text-left transition-all duration-150 ${
                    isSelected
                      ? 'border-sky-500/50 bg-sky-500/10'
                      : 'border-transparent hover:border-zinc-800 hover:bg-zinc-900/70'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium text-zinc-200 group-hover:text-white">
                        {item.region}
                      </span>
                      <span className="font-mono-num shrink-0 text-[11px] text-zinc-400">
                        {item.count} ({item.sharePct.toFixed(0)}%) ·{' '}
                        <span className={severityTheme.textClass}>
                          M{formatMagnitude(item.maxMagnitude)}
                        </span>
                      </span>
                    </div>
                    <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-zinc-800/90">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(4, item.sharePct)}%`,
                          backgroundColor:
                            item.unusualCount > 0
                              ? CHART_COLORS.unusualBar
                              : severityTheme.hex,
                        }}
                      />
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="mt-3 flex min-h-[24px] items-center justify-between border-t border-zinc-800/80 pt-2.5 text-[11px] text-zinc-500">
        <span>
          Top {topRegions.length} of {regions.length} active regions
        </span>
        {normalizedQuery && (
          <button
            type="button"
            onClick={() => onSelectRegion('')}
            className="cursor-pointer font-medium text-sky-400 hover:text-sky-300"
          >
            Clear region filter
          </button>
        )}
      </div>
    </section>
  );
}
