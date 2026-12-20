const US_REGION_NAMES: Record<string, string> = {
  AK: 'Alaska',
  AL: 'Alabama',
  AR: 'Arkansas',
  AZ: 'Arizona',
  CA: 'California',
  CO: 'Colorado',
  CT: 'Connecticut',
  DE: 'Delaware',
  FL: 'Florida',
  GA: 'Georgia',
  HI: 'Hawaii',
  IA: 'Iowa',
  ID: 'Idaho',
  IL: 'Illinois',
  IN: 'Indiana',
  KS: 'Kansas',
  KY: 'Kentucky',
  LA: 'Louisiana',
  MA: 'Massachusetts',
  MD: 'Maryland',
  ME: 'Maine',
  MI: 'Michigan',
  MN: 'Minnesota',
  MO: 'Missouri',
  MS: 'Mississippi',
  MT: 'Montana',
  NC: 'North Carolina',
  ND: 'North Dakota',
  NE: 'Nebraska',
  NH: 'New Hampshire',
  NJ: 'New Jersey',
  NM: 'New Mexico',
  NV: 'Nevada',
  NY: 'New York',
  OH: 'Ohio',
  OK: 'Oklahoma',
  OR: 'Oregon',
  PA: 'Pennsylvania',
  PR: 'Puerto Rico',
  RI: 'Rhode Island',
  SC: 'South Carolina',
  SD: 'South Dakota',
  TN: 'Tennessee',
  TX: 'Texas',
  UT: 'Utah',
  VA: 'Virginia',
  VI: 'U.S. Virgin Islands',
  VT: 'Vermont',
  WA: 'Washington',
  WI: 'Wisconsin',
  WV: 'West Virginia',
  WY: 'Wyoming',
};

export function extractRegion(place: string): string {
  const trimmed = place.trim();
  if (!trimmed) {
    return 'Unknown';
  }

  const commaIndex = trimmed.lastIndexOf(',');
  if (commaIndex !== -1 && commaIndex < trimmed.length - 1) {
    const suffix = trimmed.slice(commaIndex + 1).trim();
    const mapped = US_REGION_NAMES[suffix.toUpperCase()];
    return mapped ?? suffix;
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
  const rounded = Math.abs(depthKm) < 10 ? depthKm.toFixed(1) : Math.round(depthKm).toString();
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
