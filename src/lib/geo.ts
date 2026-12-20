import {
  geoGraticule10,
  geoNaturalEarth1,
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
): ProjectedWorldMap {
  const { width, height, padding } = UI_LIMITS.mapViewport;
  const preset =
    MAP_PRESETS.find((item) => item.id === presetId) ?? MAP_PRESETS[0];

  const baseProjection: GeoProjection = geoNaturalEarth1().fitExtent(
    [
      [padding, padding],
      [width - padding, height - padding],
    ],
    sphereOutline,
  );

  if (preset) {
    baseProjection.rotate([preset.rotate[0], preset.rotate[1], preset.rotate[2]]);
    const effectiveScale = preset.scaleMultiplier * zoomMultiplier;
    if (effectiveScale !== 1) {
      baseProjection.scale(baseProjection.scale() * effectiveScale);
    }
  }

  const pathGenerator = geoPath(baseProjection);

  return {
    spherePath: pathGenerator(sphereOutline) ?? '',
    graticulePath: pathGenerator(graticule) ?? '',
    landPath: pathGenerator(landFeature) ?? '',
    bordersPath: pathGenerator(countryBorders) ?? '',
    projectPoint: (lon: number, lat: number) => {
      const coords = baseProjection([lon, lat]);
      if (!coords) {
        return null;
      }
      const [x, y] = coords;
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        return null;
      }
      return { x, y };
    },
  };
}
