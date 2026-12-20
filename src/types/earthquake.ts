import type {
  ALERT_LEVEL,
  ANOMALY_FILTER,
  ANOMALY_REASON,
  API_ERROR_CODE,
  CHART_VIEW,
  FEED_SOURCE,
  MAP_LAYER_MODE,
  MAP_PRESET_ID,
  SEVERITY_LEVEL,
  SORT_DIRECTION,
  SORT_FIELD,
  USGS_ALERT_LEVEL,
} from '../constants';

export type UsgsAlertLevel =
  (typeof USGS_ALERT_LEVEL)[keyof typeof USGS_ALERT_LEVEL];
export type SeverityLevel =
  (typeof SEVERITY_LEVEL)[keyof typeof SEVERITY_LEVEL];
export type AnomalyReason =
  (typeof ANOMALY_REASON)[keyof typeof ANOMALY_REASON];
export type AlertLevel = (typeof ALERT_LEVEL)[keyof typeof ALERT_LEVEL];
export type FeedSource = (typeof FEED_SOURCE)[keyof typeof FEED_SOURCE];
export type SortField = (typeof SORT_FIELD)[keyof typeof SORT_FIELD];
export type SortDirection =
  (typeof SORT_DIRECTION)[keyof typeof SORT_DIRECTION];
export type AnomalyFilter =
  (typeof ANOMALY_FILTER)[keyof typeof ANOMALY_FILTER];
export type MapPresetId =
  (typeof MAP_PRESET_ID)[keyof typeof MAP_PRESET_ID];
export type MapLayerMode =
  (typeof MAP_LAYER_MODE)[keyof typeof MAP_LAYER_MODE];
export type ChartView = (typeof CHART_VIEW)[keyof typeof CHART_VIEW];
export type ApiErrorCode =
  (typeof API_ERROR_CODE)[keyof typeof API_ERROR_CODE];

export interface EarthquakeEvent {
  id: string;
  magnitude: number | null;
  place: string;
  region: string;
  time: number;
  updated: number;
  url: string;
  felt: number | null;
  tsunami: boolean;
  usgsAlert: UsgsAlertLevel | null;
  status: string;
  significance: number;
  magType: string | null;
  longitude: number;
  latitude: number;
  depthKm: number;
}

export interface EarthquakeFeedResult {
  events: EarthquakeEvent[];
  generatedAt: number;
  fetchedAt: number;
  source: FeedSource;
}

export interface UnusualEvent {
  event: EarthquakeEvent;
  reasons: AnomalyReason[];
  summary: string;
}

export interface ClusterGroup {
  id: string;
  region: string;
  count: number;
  maxMagnitude: number;
  centroid: {
    lat: number;
    lon: number;
  };
  eventIds: string[];
}

export interface AnomalyAnalysis {
  unusualEvents: UnusualEvent[];
  clusters: ClusterGroup[];
  anomalyMap: Record<string, AnomalyReason[]>;
  reasonCounts: Record<AnomalyReason, number>;
}

export interface ActionCard {
  level: AlertLevel;
  label: string;
  title: string;
  trigger: string;
  actions: readonly string[];
}

export interface AlertSummary {
  level: AlertLevel;
  headline: string;
  rationale: string;
  activeCard: ActionCard;
  allCards: ActionCard[];
}

export interface MagnitudeBucket {
  range: string;
  label: string;
  severity: SeverityLevel;
  count: number;
  unusualCount: number;
}

export interface HourlyActivityPoint {
  hourLabel: string;
  count: number;
  unusualCount: number;
  maxMagnitude: number;
}

export interface RegionSummary {
  region: string;
  count: number;
  maxMagnitude: number | null;
  avgDepthKm: number;
  sharePct: number;
  unusualCount: number;
  centroidLat: number;
  centroidLon: number;
}

export interface EventFilters {
  minMagnitude: number;
  regionQuery: string;
  anomalyFilter: AnomalyFilter;
}

export interface EventSort {
  field: SortField;
  direction: SortDirection;
}
