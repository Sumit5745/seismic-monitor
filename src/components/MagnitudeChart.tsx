import { SEVERITY_LEGEND_ORDER } from '../config/seismic';
import { SEVERITY_THEME } from '../config/theme';
import type { EarthquakeEvent, MagnitudeBucket } from '../types/earthquake';
import { MagnitudeBarView } from './charts/MagnitudeBarView';

interface MagnitudeChartProps {
  events: EarthquakeEvent[];
  buckets: MagnitudeBucket[];
}

export function MagnitudeChart({ events, buckets }: MagnitudeChartProps) {
  const totalEvents = events.length;

  return (
    <section
      aria-label="Magnitude distribution"
      className="flex h-full flex-col justify-between rounded-lg border border-zinc-800/90 bg-[#111114] p-4"
    >
      <div>
        <div className="flex min-h-[2.5rem] items-start justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold tracking-wide text-zinc-200 uppercase">
              Magnitude Distribution
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              {totalEvents} matching events across severity bands
            </p>
          </div>
        </div>

        <div className="mt-3 h-[230px] w-full min-w-0">
          {totalEvents === 0 ? (
            <div className="flex h-full items-center justify-center rounded border border-dashed border-zinc-800 text-xs text-zinc-500">
              No events in current filter window
            </div>
          ) : (
            <MagnitudeBarView buckets={buckets} totalEvents={totalEvents} />
          )}
        </div>
      </div>

      <div className="mt-3 flex min-h-[24px] flex-wrap items-center gap-3 border-t border-zinc-800/80 pt-2.5 text-[11px] text-zinc-500">
        {SEVERITY_LEGEND_ORDER.map((level) => (
          <span key={level} className="flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full ${SEVERITY_THEME[level].dotClass}`}
            />
            {SEVERITY_THEME[level].label} ({SEVERITY_THEME[level].rangeLabel})
          </span>
        ))}
      </div>
    </section>
  );
}
