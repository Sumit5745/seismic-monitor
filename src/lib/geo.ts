import {
  geoEquirectangular,
  geoGraticule10,
  geoPath,
  type GeoProjection,
  type GeoSphere,
} from 'd3-geo';
import { feature, mesh } from 'topojson-client';
import type {
  GeometryCollection,
  Objects,
  Topology,
} from 'topojson-specification';
import rawCountriesAtlas from 'world-atlas/countries-110m.json';
import { MAP_PRESETS } from '../config/seismic';
import { UI_LIMITS } from '../constants';
import type { MapPresetId } from '../types/earthquake';

type WorldAtlasObjects = Objects & {
  countries: GeometryCollection;
  land: GeometryCollection;
};

function isTopology(value: unknown): value is Topology<WorldAtlasObjects> {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  if (!('type' in value) || value.type !== 'Topology') {
    return false;
  }
  if (
    !('objects' in value) ||
    typeof value.objects !== 'object' ||
    value.objects === null
  ) {
    return false;
  }
  return 'countries' in value.objects && 'land' in value.objects;
}

const worldTopology: Topology<WorldAtlasObjects> = (() => {
  if (!isTopology(rawCountriesAtlas)) {
    throw new Error('Invalid world-atlas countries topology');
  }
  return rawCountriesAtlas;
})();

const landFeature = feature(worldTopology, worldTopology.objects.land);
const countryBorders = mesh(
  worldTopology,
  worldTopology.objects.countries,
  (a, b) => a !== b,
);
const graticule = geoGraticule10();
const sphereOutline: GeoSphere = { type: 'Sphere' };

export interface ProjectedWorldMap {
  spherePath: string;
  graticulePath: string;
  landPath: string;
  bordersPath: string;
  projectPoint: (lon: number, lat: number) => { x: number; y: number } | null;
}

export function buildWorldMap(
  presetId: MapPresetId,
  zoomMultiplier: number = 1,
  panOffset: { lon: number; lat: number } = { lon: 0, lat: 0 },
): ProjectedWorldMap {
  const { width, height } = UI_LIMITS.mapViewport;
  const preset =
    MAP_PRESETS.find((item) => item.id === presetId) ?? MAP_PRESETS[0];

  const baseScale = (width / (2 * Math.PI)) * (preset?.scaleMultiplier ?? 1) * zoomMultiplier;
  const rotateLon = (preset?.rotate[0] ?? 0) + panOffset.lon;
  const rotateLat = Math.max(-60, Math.min(60, (preset?.rotate[1] ?? 0) + panOffset.lat));

  const projection: GeoProjection = geoEquirectangular()
    .scale(baseScale)
    .translate([width / 2, height * 0.56])
    .rotate([rotateLon, rotateLat, 0]);

  const pathGenerator = geoPath(projection);

  return {
    spherePath: pathGenerator(sphereOutline) ?? '',
    graticulePath: pathGenerator(graticule) ?? '',
    landPath: pathGenerator(landFeature) ?? '',
    bordersPath: pathGenerator(countryBorders) ?? '',
    projectPoint: (lon: number, lat: number) => {
      const coords = projection([lon, lat]);
      if (!coords) {
        return null;
      }
      const [x, y] = coords;
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        return null;
      }
      if (x < -10 || x > width + 10 || y < -10 || y > height + 10) {
        return null;
      }
      return { x, y };
    },
  };
}
