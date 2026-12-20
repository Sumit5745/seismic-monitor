import type {
  ActionCard,
  AlertLevel,
  AnomalyFilter,
  AnomalyReason,
  SeverityLevel,
  SortDirection,
  SortField,
} from '../types/earthquake';

export const FEED_CONFIG = {
  endpoint:
    import.meta.env.VITE_USGS_FEED_URL ??
    'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson',
  cacheKey: 'seismic_monitor_usgs_all_day_v1',
  cacheFreshMs: 45_000,
  requestTimeoutMs: 12_000,
  pollIntervalMs: 60_000,
  staleThresholdMs: 90_000,
  clockTickMs: 15_000,
} as const;

export const ANOMALY_THRESHOLDS = {
  strongMagnitude: 5.0,
  majorMagnitude: 6.0,
  moderateMagnitude: 4.5,
  lightMagnitude: 2.5,
  shallowDepthKm: 10,
  shallowMinMagnitude: 4.0,
  clusterRadiusKm: 50,
  clusterWindowHours: 6,
  clusterWindowMs: 6 * 60 * 60 * 1000,
  clusterMinEvents: 4,
  earthRadiusKm: 6371,
} as const;

export const SEVERITY_RULES: ReadonlyArray<{
  level: SeverityLevel;
  minExclusive: number | null;
  maxExclusive: number | null;
  rangeLabel: string;
}> = [
  {
    level: 'minor',
    minExclusive: null,
    maxExclusive: ANOMALY_THRESHOLDS.lightMagnitude,
    rangeLabel: `< ${ANOMALY_THRESHOLDS.lightMagnitude}`,
  },
  {
    level: 'light',
    minExclusive: ANOMALY_THRESHOLDS.lightMagnitude,
    maxExclusive: ANOMALY_THRESHOLDS.moderateMagnitude,
    rangeLabel: `${ANOMALY_THRESHOLDS.lightMagnitude}–${(ANOMALY_THRESHOLDS.moderateMagnitude - 0.1).toFixed(1)}`,
  },
  {
    level: 'moderate',
    minExclusive: ANOMALY_THRESHOLDS.moderateMagnitude,
    maxExclusive: ANOMALY_THRESHOLDS.strongMagnitude,
    rangeLabel: `${ANOMALY_THRESHOLDS.moderateMagnitude}–${(ANOMALY_THRESHOLDS.strongMagnitude - 0.1).toFixed(1)}`,
  },
  {
    level: 'strong',
    minExclusive: ANOMALY_THRESHOLDS.strongMagnitude,
    maxExclusive: ANOMALY_THRESHOLDS.majorMagnitude,
    rangeLabel: `${ANOMALY_THRESHOLDS.strongMagnitude.toFixed(1)}–${(ANOMALY_THRESHOLDS.majorMagnitude - 0.1).toFixed(1)}`,
  },
  {
    level: 'major',
    minExclusive: ANOMALY_THRESHOLDS.majorMagnitude,
    maxExclusive: null,
    rangeLabel: `${ANOMALY_THRESHOLDS.majorMagnitude.toFixed(1)}+`,
  },
];

export const MAGNITUDE_BUCKET_DEFS: ReadonlyArray<{
  range: string;
  label: string;
  maxExclusive: number | null;
  severity: SeverityLevel;
}> = [
  { range: '<1.0', label: '< 1.0', maxExclusive: 1.0, severity: 'minor' },
  { range: '1.0-1.9', label: '1.0–1.9', maxExclusive: 2.0, severity: 'minor' },
  { range: '2.0-2.9', label: '2.0–2.9', maxExclusive: 3.0, severity: 'light' },
  { range: '3.0-3.9', label: '3.0–3.9', maxExclusive: 4.0, severity: 'light' },
  { range: '4.0-4.9', label: '4.0–4.9', maxExclusive: 5.0, severity: 'moderate' },
  { range: '5.0+', label: '5.0+', maxExclusive: null, severity: 'strong' },
];

export const ANOMALY_REASON_ORDER: readonly AnomalyReason[] = [
  'tsunami',
  'strong',
  'shallow',
  'cluster',
];

export const SEVERITY_LEGEND_ORDER: readonly SeverityLevel[] = [
  'minor',
  'light',
  'moderate',
  'strong',
];

export const MAGNITUDE_FILTER_PRESETS: ReadonlyArray<{
  label: string;
  value: number;
}> = [
  { label: 'All', value: 0 },
  { label: `M ${ANOMALY_THRESHOLDS.lightMagnitude}+`, value: ANOMALY_THRESHOLDS.lightMagnitude },
  { label: `M ${ANOMALY_THRESHOLDS.shallowMinMagnitude.toFixed(1)}+`, value: ANOMALY_THRESHOLDS.shallowMinMagnitude },
  { label: `M ${ANOMALY_THRESHOLDS.strongMagnitude.toFixed(1)}+`, value: ANOMALY_THRESHOLDS.strongMagnitude },
];

export const ANOMALY_FILTER_OPTIONS: ReadonlyArray<{
  label: string;
  value: AnomalyFilter;
}> = [
  { label: 'All events', value: 'all' },
  { label: 'Any unusual', value: 'any' },
  { label: `Strong (M${ANOMALY_THRESHOLDS.strongMagnitude.toFixed(1)}+)`, value: 'strong' },
  { label: `Shallow (<=${ANOMALY_THRESHOLDS.shallowDepthKm} km)`, value: 'shallow' },
  { label: `${ANOMALY_THRESHOLDS.clusterWindowHours}h Cluster`, value: 'cluster' },
  { label: 'Tsunami flag', value: 'tsunami' },
];

export const DEFAULT_FILTERS = {
  minMagnitude: 0,
  regionQuery: '',
  anomalyFilter: 'all' as AnomalyFilter,
};

export const DEFAULT_SORT: { field: SortField; direction: SortDirection } = {
  field: 'time',
  direction: 'desc',
};

export type MapPresetId = 'global' | 'pacific' | 'americas' | 'emea';

export interface MapPresetConfig {
  id: MapPresetId;
  label: string;
  rotate: readonly [number, number, number];
  scaleMultiplier: number;
}

export const MAP_PRESETS: ReadonlyArray<MapPresetConfig> = [
  { id: 'global', label: 'Global', rotate: [0, 0, 0], scaleMultiplier: 1 },
  { id: 'pacific', label: 'Pacific Ring', rotate: [-165, -5, 0], scaleMultiplier: 1.15 },
  { id: 'americas', label: 'Americas', rotate: [85, -10, 0], scaleMultiplier: 1.35 },
  { id: 'emea', label: 'Eurasia', rotate: [-30, -25, 0], scaleMultiplier: 1.35 },
];

export const UI_LIMITS = {
  defaultPageSize: 15,
  pageSizeOptions: [15, 25, 50] as const,
  topBannerAnomalies: 4,
  topRegionsShown: 5,
  timelineHours: 24,
  mapViewport: {
    width: 560,
    height: 270,
    padding: 6,
  },
} as const;

export const ALERT_LEVEL_ORDER: readonly AlertLevel[] = [
  'normal',
  'watch',
  'warning',
  'critical',
];

export const ALERT_PLAYBOOK: Record<AlertLevel, ActionCard> = {
  normal: {
    level: 'normal',
    label: 'Normal',
    title: 'Routine Monitoring',
    trigger: `No M${ANOMALY_THRESHOLDS.shallowMinMagnitude.toFixed(1)}+ shallow ruptures, swarms, or tsunami advisories.`,
    actions: [
      'Keep emergency water, flashlight, and offline contacts accessible.',
      'Verify building gas shut-off wrench and heavy furniture anchors.',
      'Review local seismic notification settings on mobile devices.',
    ],
  },
  watch: {
    level: 'watch',
    label: 'Watch',
    title: 'Localized Swarm or Shallow Activity',
    trigger: `${ANOMALY_THRESHOLDS.clusterMinEvents}+ events within ${ANOMALY_THRESHOLDS.clusterRadiusKm} km in ${ANOMALY_THRESHOLDS.clusterWindowHours}h, or shallow M${ANOMALY_THRESHOLDS.shallowMinMagnitude.toFixed(1)}–${(ANOMALY_THRESHOLDS.strongMagnitude - 0.1).toFixed(1)} rupture.`,
    actions: [
      'Monitor follow-up foreshocks or aftershocks in the flagged region.',
      'Secure fragile items on high shelves and keep shoes beside the bed.',
      'Confirm family check-in channels and nearest safe open staging area.',
    ],
  },
  warning: {
    level: 'warning',
    label: 'Warning',
    title: `Strong Seismic Event (M${ANOMALY_THRESHOLDS.strongMagnitude.toFixed(1)}–${(ANOMALY_THRESHOLDS.majorMagnitude - 0.1).toFixed(1)})`,
    trigger: `Magnitude ${ANOMALY_THRESHOLDS.strongMagnitude.toFixed(1)}+ event detected with potential local shaking.`,
    actions: [
      'Inspect walls, chimneys, and utility lines for cracks or gas odor.',
      'Expect noticeable aftershocks over the next 24–72 hours.',
      'Avoid unreinforced masonry buildings and follow local civil notices.',
    ],
  },
  critical: {
    level: 'critical',
    label: 'Critical',
    title: `Major Quake (M${ANOMALY_THRESHOLDS.majorMagnitude.toFixed(1)}+) or Tsunami Flag`,
    trigger: `Tsunami advisory active or magnitude ${ANOMALY_THRESHOLDS.majorMagnitude.toFixed(1)}+ earthquake recorded.`,
    actions: [
      'Coastal zones: move to higher ground immediately—do not wait for sirens.',
      'If shaking starts, Drop, Cover, and Hold On away from windows.',
      'Follow official NOAA/PTWC and USGS bulletins; keep roadways clear for responders.',
    ],
  },
};

export const US_STATE_ABBREVIATIONS: Record<string, string> = {
  AK: 'Alaska',
  AL: 'Alabama',
  AR: 'Arkansas',
  AZ: 'Arizona',
  CA: 'California',
  CO: 'Colorado',
  CT: 'Connecticut',
  DC: 'District of Columbia',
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
