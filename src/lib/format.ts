import { US_STATE_ABBREVIATIONS } from '../constants';

const REGION_DISPLAY_NAMES =
  typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : null;

function resolveRegionCode(token: string): string {
  const upper = token.toUpperCase();
  const stateName = US_STATE_ABBREVIATIONS[upper];
  if (stateName) {
    return stateName;
  }

  if (/^[A-Z]{2}$/.test(upper) && REGION_DISPLAY_NAMES) {
    try {
      const resolved = REGION_DISPLAY_NAMES.of(upper);
      if (resolved && resolved !== upper) {
        return resolved;
      }
    } catch {
      // Fallback to raw token if not a valid ISO 3166-1 alpha-2 code
    }
  }

  return token;
}

export function extractRegion(place: string): string {
  const trimmed = place.trim();
  if (!trimmed) {
    return 'Unknown';
  }

  const commaIndex = trimmed.lastIndexOf(',');
  if (commaIndex !== -1 && commaIndex < trimmed.length - 1) {
    const suffix = trimmed.slice(commaIndex + 1).trim();
    return resolveRegionCode(suffix);
  }

  const ofMatch = /\bof\s+(.+)$/i.exec(trimmed);
  if (ofMatch && ofMatch[1]) {
    return ofMatch[1].trim();
  }

  return trimmed;
}

export function formatMagnitude(magnitude: number | null): string {
  if (magnitude === null || !Number.isFinite(magnitude)) {
    return '—';
  }
  return magnitude.toFixed(1);
}

export function formatDepth(depthKm: number): string {
  if (!Number.isFinite(depthKm)) {
    return '—';
  }
  const rounded =
    Math.abs(depthKm) < 10 ? depthKm.toFixed(1) : Math.round(depthKm).toString();
  return `${rounded} km`;
}

export function formatTimeAgo(timestampMs: number, nowMs: number = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 60) {
    return diffSec <= 5 ? 'just now' : `${diffSec}s ago`;
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return `${diffMin}m ago`;
  }
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) {
    const remMin = diffMin % 60;
    return remMin > 0 ? `${diffHr}h ${remMin}m ago` : `${diffHr}h ago`;
  }
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

export function formatClockTime(timestampMs: number): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(timestampMs));
}

export function formatEventTimestamp(timestampMs: number): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestampMs));
}
