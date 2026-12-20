import {
  ALERT_LEVEL,
  ANOMALY_FILTER,
  ANOMALY_REASON,
  ANOMALY_THRESHOLDS,
  MAP_PRESET_ID,
  SEVERITY_LEVEL,
  SORT_DIRECTION,
  SORT_FIELD,
} from '../constants';
import type {
  ActionCard,
  AlertLevel,
  AnomalyFilter,
  AnomalyReason,
  EventFilters,
  EventSort,
  MapPresetId,
  SeverityLevel,
} from '../types/earthquake';

export const SEVERITY_RULES: ReadonlyArray<{
  level: SeverityLevel;
  minExclusive: number | null;
  maxExclusive: number | null;
  rangeLabel: string;
}> = [
  {
    level: SEVERITY_LEVEL.MINOR,
    minExclusive: null,
    maxExclusive: ANOMALY_THRESHOLDS.lightMagnitude,
    rangeLabel: `< ${ANOMALY_THRESHOLDS.lightMagnitude}`,
  },
  {
    level: SEVERITY_LEVEL.LIGHT,
    minExclusive: ANOMALY_THRESHOLDS.lightMagnitude,
    maxExclusive: ANOMALY_THRESHOLDS.moderateMagnitude,
    rangeLabel: `${ANOMALY_THRESHOLDS.lightMagnitude}–${(ANOMALY_THRESHOLDS.moderateMagnitude - 0.1).toFixed(1)}`,
  },
  {
    level: SEVERITY_LEVEL.MODERATE,
    minExclusive: ANOMALY_THRESHOLDS.moderateMagnitude,
    maxExclusive: ANOMALY_THRESHOLDS.strongMagnitude,
    rangeLabel: `${ANOMALY_THRESHOLDS.moderateMagnitude}–${(ANOMALY_THRESHOLDS.strongMagnitude - 0.1).toFixed(1)}`,
  },
  {
    level: SEVERITY_LEVEL.STRONG,
    minExclusive: ANOMALY_THRESHOLDS.strongMagnitude,
    maxExclusive: ANOMALY_THRESHOLDS.majorMagnitude,
    rangeLabel: `${ANOMALY_THRESHOLDS.strongMagnitude.toFixed(1)}–${(ANOMALY_THRESHOLDS.majorMagnitude - 0.1).toFixed(1)}`,
  },
  {
    level: SEVERITY_LEVEL.MAJOR,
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
  { range: '<1.0', label: '< 1.0', maxExclusive: 1.0, severity: SEVERITY_LEVEL.MINOR },
  { range: '1.0-1.9', label: '1.0–1.9', maxExclusive: 2.0, severity: SEVERITY_LEVEL.MINOR },
  { range: '2.0-2.9', label: '2.0–2.9', maxExclusive: 3.0, severity: SEVERITY_LEVEL.LIGHT },
  { range: '3.0-3.9', label: '3.0–3.9', maxExclusive: 4.0, severity: SEVERITY_LEVEL.LIGHT },
  { range: '4.0-4.9', label: '4.0–4.9', maxExclusive: 5.0, severity: SEVERITY_LEVEL.MODERATE },
  { range: '5.0+', label: '5.0+', maxExclusive: null, severity: SEVERITY_LEVEL.STRONG },
];

export const ANOMALY_REASON_ORDER: readonly AnomalyReason[] = [
  ANOMALY_REASON.TSUNAMI,
  ANOMALY_REASON.STRONG,
  ANOMALY_REASON.SHALLOW,
  ANOMALY_REASON.CLUSTER,
];

export const SEVERITY_LEGEND_ORDER: readonly SeverityLevel[] = [
  SEVERITY_LEVEL.MINOR,
  SEVERITY_LEVEL.LIGHT,
  SEVERITY_LEVEL.MODERATE,
  SEVERITY_LEVEL.STRONG,
];

export const MAGNITUDE_FILTER_PRESETS: ReadonlyArray<{
  label: string;
  value: number;
}> = [
  { label: 'All', value: 0 },
  {
    label: `M ${ANOMALY_THRESHOLDS.lightMagnitude}+`,
    value: ANOMALY_THRESHOLDS.lightMagnitude,
  },
  {
    label: `M ${ANOMALY_THRESHOLDS.shallowMinMagnitude.toFixed(1)}+`,
    value: ANOMALY_THRESHOLDS.shallowMinMagnitude,
  },
  {
    label: `M ${ANOMALY_THRESHOLDS.strongMagnitude.toFixed(1)}+`,
    value: ANOMALY_THRESHOLDS.strongMagnitude,
  },
];

export const ANOMALY_FILTER_OPTIONS: ReadonlyArray<{
  label: string;
  value: AnomalyFilter;
}> = [
  { label: 'All events', value: ANOMALY_FILTER.ALL },
  { label: 'Any unusual', value: ANOMALY_FILTER.ANY },
  {
    label: `Strong (M${ANOMALY_THRESHOLDS.strongMagnitude.toFixed(1)}+)`,
    value: ANOMALY_FILTER.STRONG,
  },
  {
    label: `Shallow (<=${ANOMALY_THRESHOLDS.shallowDepthKm} km)`,
    value: ANOMALY_FILTER.SHALLOW,
  },
  {
    label: `${ANOMALY_THRESHOLDS.clusterWindowHours}h Cluster`,
    value: ANOMALY_FILTER.CLUSTER,
  },
  { label: 'Tsunami flag', value: ANOMALY_FILTER.TSUNAMI },
];

export const DEFAULT_FILTERS: EventFilters = {
  minMagnitude: 0,
  regionQuery: '',
  anomalyFilter: ANOMALY_FILTER.ALL,
};

export const DEFAULT_SORT: EventSort = {
  field: SORT_FIELD.TIME,
  direction: SORT_DIRECTION.DESC,
};

export interface MapPresetConfig {
  id: MapPresetId;
  label: string;
  rotate: readonly [number, number, number];
  scaleMultiplier: number;
}

export const MAP_PRESETS: ReadonlyArray<MapPresetConfig> = [
  {
    id: MAP_PRESET_ID.GLOBAL,
    label: 'Global',
    rotate: [0, 0, 0],
    scaleMultiplier: 1,
  },
  {
    id: MAP_PRESET_ID.PACIFIC,
    label: 'Pacific Ring',
    rotate: [-165, -5, 0],
    scaleMultiplier: 1.15,
  },
  {
    id: MAP_PRESET_ID.AMERICAS,
    label: 'Americas',
    rotate: [85, -10, 0],
    scaleMultiplier: 1.35,
  },
  {
    id: MAP_PRESET_ID.EMEA,
    label: 'Eurasia',
    rotate: [-30, -25, 0],
    scaleMultiplier: 1.35,
  },
];

export const ALERT_LEVEL_ORDER: readonly AlertLevel[] = [
  ALERT_LEVEL.NORMAL,
  ALERT_LEVEL.WATCH,
  ALERT_LEVEL.WARNING,
  ALERT_LEVEL.CRITICAL,
];

export const ALERT_PLAYBOOK: Record<AlertLevel, ActionCard> = {
  [ALERT_LEVEL.NORMAL]: {
    level: ALERT_LEVEL.NORMAL,
    label: 'Normal',
    title: 'Routine Monitoring',
    trigger: `No M${ANOMALY_THRESHOLDS.shallowMinMagnitude.toFixed(1)}+ shallow ruptures, swarms, or tsunami advisories.`,
    actions: [
      'Keep emergency water, flashlight, and offline contacts accessible.',
      'Verify building gas shut-off wrench and heavy furniture anchors.',
      'Review local seismic notification settings on mobile devices.',
    ],
  },
  [ALERT_LEVEL.WATCH]: {
    level: ALERT_LEVEL.WATCH,
    label: 'Watch',
    title: 'Localized Swarm or Shallow Activity',
    trigger: `${ANOMALY_THRESHOLDS.clusterMinEvents}+ events within ${ANOMALY_THRESHOLDS.clusterRadiusKm} km in ${ANOMALY_THRESHOLDS.clusterWindowHours}h, or shallow M${ANOMALY_THRESHOLDS.shallowMinMagnitude.toFixed(1)}–${(ANOMALY_THRESHOLDS.strongMagnitude - 0.1).toFixed(1)} rupture.`,
    actions: [
      'Monitor follow-up foreshocks or aftershocks in the flagged region.',
      'Secure fragile items on high shelves and keep shoes beside the bed.',
      'Confirm family check-in channels and nearest safe open staging area.',
    ],
  },
  [ALERT_LEVEL.WARNING]: {
    level: ALERT_LEVEL.WARNING,
    label: 'Warning',
    title: `Strong Seismic Event (M${ANOMALY_THRESHOLDS.strongMagnitude.toFixed(1)}–${(ANOMALY_THRESHOLDS.majorMagnitude - 0.1).toFixed(1)})`,
    trigger: `Magnitude ${ANOMALY_THRESHOLDS.strongMagnitude.toFixed(1)}+ event detected with potential local shaking.`,
    actions: [
      'Inspect walls, chimneys, and utility lines for cracks or gas odor.',
      'Expect noticeable aftershocks over the next 24–72 hours.',
      'Avoid unreinforced masonry buildings and follow local civil notices.',
    ],
  },
  [ALERT_LEVEL.CRITICAL]: {
    level: ALERT_LEVEL.CRITICAL,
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
