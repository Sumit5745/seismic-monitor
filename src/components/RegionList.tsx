import { Globe2 } from 'lucide-react';
import { useState } from 'react';
import type { EarthquakeEvent } from '../api/types';
import { formatDepth, formatMagnitude, formatTimeAgo } from '../lib/format';
import {
  classifySeverity,
  type AnomalyReason,
  type RegionSummary,
} from '../lib/seismic';
import { SEVERITY_META } from '../lib/severity';
import { projectLonLat, WORLD_LAND_PATHS } from '../lib/worldLand';

interface RegionListProps {
  events: EarthquakeEvent[];
  regions: RegionSummary[];
  anomalyMap: Record<string, AnomalyReason[]>;
  activeRegionQuery: string;
  onSelectRegion: (region: string) => void;
  onSelectEvent: (eventId: string) => void;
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
  const topRegions = regions.slice(0, 8);
  const normalizedQuery = activeRegionQuery.trim().toLowerCase();

  return (
    <section
      aria-label="Global coordinate breakdown and top regions"
      className="rounded-lg border border-zinc-800/90 bg-[#111114] p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xs font-semibold tracking-wide text-zinc-200 uppercase">
            Global Seismic Map & Regional Density
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Click any epicenter dot to inspect, or select a region bar to filter
          </p>
        </div>
        <Globe2 className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex flex-col justify-between overflow-hidden rounded-md border border-zinc-800/80 bg-[#09090b] p-2.5 lg:col-span-7">
          <svg
            viewBox="0 0 360 180"
            className="h-52 w-full sm:h-60"
            role="img"
            aria-label="World map with plotted earthquake epicenters"
          >
            {/* Subtle graticules */}
            <line x1="0" y1="90" x2="360" y2="90" stroke="#18181b" strokeWidth="0.6" />
            <line x1="180" y1="0" x2="180" y2="180" stroke="#18181b" strokeWidth="0.6" />
            <line x1="0" y1="45" x2="360" y2="45" stroke="#18181b" strokeWidth="0.4" strokeDasharray="2 2" />
            <line x1="0" y1="135" x2="360" y2="135" stroke="#18181b" strokeWidth="0.4" strokeDasharray="2 2" />
            <line x1="90" y1="0" x2="90" y2="180" stroke="#18181b" strokeWidth="0.4" strokeDasharray="2 2" />
            <line x1="270" y1="0" x2="270" y2="180" stroke="#18181b" strokeWidth="0.4" strokeDasharray="2 2" />

            {/* Landmass silhouettes */}
            <g fill="#18181b" stroke="#27272a" strokeWidth="0.45">
              {WORLD_LAND_PATHS.map((path, index) => (
                <path key={index} d={path} />
              ))}
            </g>

            {/* Epicenters */}
            {events.map((event) => {
              const { x, y } = projectLonLat(event.longitude, event.latitude);
              const isUnusual = Boolean(anomalyMap[event.id]?.length);
              const isHovered = hoveredEvent?.id === event.id;
              const severity = classifySeverity(event.magnitude);
              const color = SEVERITY_META[severity].hex;
              const mag = event.magnitude ?? 1;
              const baseRadius = Math.max(1.6, Math.min(6.5, mag * 0.95));

              return (
                <g key={event.id}>
                  {isUnusual && (
                    <circle
                      cx={x}
                      cy={y}
                      r={baseRadius + 2}
                      fill="none"
                      stroke={color}
                      strokeOpacity={0.35}
                      strokeWidth={0.7}
                    />
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={isHovered ? baseRadius + 1.2 : baseRadius}
                    fill={color}
                    fillOpacity={isUnusual || isHovered ? 0.95 : 0.65}
                    stroke={isHovered ? '#ffffff' : isUnusual ? '#f4f4f5' : 'none'}
                    strokeWidth={isHovered ? 0.9 : isUnusual ? 0.55 : 0}
                    className="cursor-pointer transition-all duration-150"
                    onMouseEnter={() => setHoveredEvent(event)}
                    onMouseLeave={() => setHoveredEvent(null)}
                    onClick={() => onSelectEvent(event.id)}
                  >
                    <title>
                      {`M${formatMagnitude(event.magnitude)} · ${event.place} (${event.depthKm.toFixed(1)} km)`}
                    </title>
                  </circle>
                </g>
              );
            })}
          </svg>

          <div className="mt-2 flex min-h-[20px] items-center justify-between border-t border-zinc-800/80 pt-1.5 text-[11px] text-zinc-400">
            {hoveredEvent ? (
              <div className="flex items-center gap-2 truncate">
                <span className="font-mono-num font-semibold text-zinc-100">
                  M {formatMagnitude(hoveredEvent.magnitude)}
                </span>
                <span className="truncate text-zinc-300">{hoveredEvent.place}</span>
                <span className="font-mono-num shrink-0 text-zinc-500">
                  {formatDepth(hoveredEvent.depthKm)} · {formatTimeAgo(hoveredEvent.time)}
                </span>
              </div>
            ) : (
              <>
                <span className="text-zinc-500">Equirectangular projection (180°W – 180°E)</span>
                <span className="text-zinc-500">Halo = unusual event</span>
              </>
            )}
          </div>
        </div>

        <div className="space-y-1.5 lg:col-span-5">
          {topRegions.length === 0 ? (
            <div className="flex h-full items-center justify-center py-8 text-xs text-zinc-500">
              No regions match current filters
            </div>
          ) : (
            topRegions.map((item) => {
              const isSelected =
                normalizedQuery.length > 0 &&
                item.region.toLowerCase() === normalizedQuery;
              const maxSeverity = classifySeverity(item.maxMagnitude);
              const severityColor = SEVERITY_META[maxSeverity];

              return (
                <button
                  key={item.region}
                  type="button"
                  onClick={() => onSelectRegion(isSelected ? '' : item.region)}
                  className={`group flex w-full cursor-pointer items-center justify-between gap-3 rounded-md border px-2.5 py-2 text-left transition-all duration-150 ${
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
                      <span className="font-mono-num shrink-0 text-xs text-zinc-400">
                        {item.count} ({item.sharePct.toFixed(0)}%) ·{' '}
                        <span className={severityColor.textClass}>
                          M{formatMagnitude(item.maxMagnitude)}
                        </span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-zinc-800/90">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(4, item.sharePct)}%`,
                          backgroundColor:
                            item.unusualCount > 0 ? '#f97316' : severityColor.hex,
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
    </section>
  );
}
