import { API_ERROR_CODE, USGS_ALERT_LEVEL } from '../constants';
import { extractRegion } from '../lib/format';
import type { EarthquakeEvent, UsgsAlertLevel } from '../types/earthquake';
import { EarthquakeApiError } from './errors';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

const VALID_USGS_ALERTS: ReadonlySet<string> = new Set(
  Object.values(USGS_ALERT_LEVEL),
);

function isUsgsAlert(value: unknown): value is UsgsAlertLevel {
  return typeof value === 'string' && VALID_USGS_ALERTS.has(value);
}

function normalizeFeature(raw: unknown): EarthquakeEvent | null {
  if (!isRecord(raw) || raw.type !== 'Feature' || typeof raw.id !== 'string') {
    return null;
  }

  const props = raw.properties;
  const geom = raw.geometry;
  if (!isRecord(props) || !isRecord(geom)) {
    return null;
  }

  const coords = geom.coordinates;
  if (
    !Array.isArray(coords) ||
    coords.length < 3 ||
    typeof coords[0] !== 'number' ||
    typeof coords[1] !== 'number' ||
    typeof coords[2] !== 'number'
  ) {
    return null;
  }

  if (typeof props.time !== 'number') {
    return null;
  }

  const place =
    typeof props.place === 'string' && props.place.trim().length > 0
      ? props.place.trim()
      : 'Unclassified location';

  return {
    id: raw.id,
    magnitude:
      typeof props.mag === 'number' && Number.isFinite(props.mag) ? props.mag : null,
    place,
    region: extractRegion(place),
    time: props.time,
    updated: typeof props.updated === 'number' ? props.updated : props.time,
    url: typeof props.url === 'string' ? props.url : '',
    felt: typeof props.felt === 'number' ? props.felt : null,
    tsunami: props.tsunami === 1,
    usgsAlert: isUsgsAlert(props.alert) ? props.alert : null,
    status: typeof props.status === 'string' ? props.status : 'unknown',
    significance: typeof props.sig === 'number' ? props.sig : 0,
    magType: typeof props.magType === 'string' ? props.magType : null,
    longitude: coords[0],
    latitude: coords[1],
    depthKm: Number.isFinite(coords[2]) ? coords[2] : 0,
  };
}

export function parseUsgsPayload(payload: unknown): {
  events: EarthquakeEvent[];
  generatedAt: number;
} {
  if (!isRecord(payload) || payload.type !== 'FeatureCollection') {
    throw new EarthquakeApiError(
      'Unexpected USGS feed format: missing FeatureCollection',
      API_ERROR_CODE.INVALID_PAYLOAD,
    );
  }

  if (!Array.isArray(payload.features)) {
    throw new EarthquakeApiError(
      'Unexpected USGS feed format: features array missing',
      API_ERROR_CODE.INVALID_PAYLOAD,
    );
  }

  const events: EarthquakeEvent[] = [];
  for (const feature of payload.features) {
    const normalized = normalizeFeature(feature);
    if (normalized) {
      events.push(normalized);
    }
  }

  events.sort((a, b) => b.time - a.time);

  const generatedAt =
    isRecord(payload.metadata) && typeof payload.metadata.generated === 'number'
      ? payload.metadata.generated
      : Date.now();

  return { events, generatedAt };
}
