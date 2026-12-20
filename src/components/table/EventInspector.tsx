import { ExternalLink, X } from 'lucide-react';
import { useEffect } from 'react';
import type { EarthquakeEvent } from '../../api/types';
import { formatDepth, formatMagnitude } from '../../lib/format';

interface EventInspectorProps {
  event: EarthquakeEvent;
  onClose: () => void;
}

export function EventInspector({ event, onClose }: EventInspectorProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      role="region"
      aria-label="Selected earthquake details"
      className="animate-fade-in flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-900/70 px-4 py-3 text-xs"
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-mono-num rounded border border-zinc-700 bg-zinc-950 px-2 py-0.5 font-semibold text-zinc-100">
          M {formatMagnitude(event.magnitude)}
        </span>
        <span className="font-medium text-zinc-100">{event.place}</span>
        <span className="font-mono-num text-zinc-400">
          {event.latitude.toFixed(3)}°, {event.longitude.toFixed(3)}° ·{' '}
          {formatDepth(event.depthKm)} depth · sig {event.significance}
          {event.felt !== null ? ` · ${event.felt} felt` : ''}
        </span>
      </div>
      <div className="flex items-center gap-3">
        {event.url && (
          <a
            href={event.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-sky-400 hover:text-sky-300"
          >
            Open USGS report
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close event inspector"
          className="cursor-pointer rounded p-1 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
