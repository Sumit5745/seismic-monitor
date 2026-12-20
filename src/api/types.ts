import type { UsgsAlertLevel } from '../types/earthquake';

export interface UsgsFeedMetadata {
  generated: number;
  url: string;
  title: string;
  status: number;
  api: string;
  count: number;
}

export interface UsgsFeatureProperties {
  mag: number | null;
  place: string | null;
  time: number;
  updated: number;
  url: string;
  detail: string;
  felt: number | null;
  cdi: number | null;
  mmi: number | null;
  alert: UsgsAlertLevel | null;
  status: string;
  tsunami: 0 | 1;
  sig: number;
  net: string;
  code: string;
  magType: string | null;
  type: string;
  title: string;
}

export interface UsgsFeatureGeometry {
  type: 'Point';
  coordinates: [number, number, number];
}

export interface UsgsFeature {
  type: 'Feature';
  id: string;
  properties: UsgsFeatureProperties;
  geometry: UsgsFeatureGeometry;
}

export interface UsgsGeoJsonResponse {
  type: 'FeatureCollection';
  metadata: UsgsFeedMetadata;
  features: UsgsFeature[];
}
