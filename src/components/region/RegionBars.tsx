import { SEVERITY_THEME } from '../../config/theme';
import { classifySeverity } from '../../lib/anomalies';
import { formatMagnitude } from '../../lib/format';
import type { RegionSummary } from '../../types/earthquake';

interface RegionBarsProps {
  regions: RegionSummary[];
  activeRegionQuery: string;
  onSelectRegion: (region: string) => void;
}

export function RegionBars({
  regions,
  activeRegionQuery,
  onSelectRegion,
}: RegionBarsProps) {
  const normalizedQuery = activeRegionQuery.trim().toLowerCase();

  if (regions.length === 0) {
    return (
      <div className="flex h-full min-h-[160px] items-center justify-center text-xs text-zinc-500">
        No regions match current filters
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      {regions.map((item) => {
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
            className={`group flex w-full cursor-pointer items-center justify-between gap-3 rounded-md border px-2.5 py-2 text-left transition-all duration-150 ${
              isSelected
                ? 'border-sky-500/50 bg-sky-500/10'
                : 'border-transparent hover:border-zinc-800 hover:bg-zinc-900/70'
            }`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-xs font-medium text-zinc-200 group-hover:text-white">
                    {item.region}
                  </span>
                  {item.unusualCount > 0 && (
                    <span className="shrink-0 rounded border border-orange-500/35 bg-orange-500/10 px-1.5 py-0.5 text-[10px] font-medium text-orange-300">
                      {item.unusualCount} unusual
                    </span>
                  )}
                </div>
                <span className="font-mono-num shrink-0 text-[11px] text-zinc-400">
                  {item.count} ({item.sharePct.toFixed(0)}%) ·{' '}
                  <span className={severityTheme.textClass}>
                    M{formatMagnitude(item.maxMagnitude)}
                  </span>
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800/90">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(4, item.sharePct)}%`,
                    backgroundColor: severityTheme.hex,
                  }}
                />
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
