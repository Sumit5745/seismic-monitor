import { describe, expect, it } from 'vitest';
import { UI_LIMITS } from '../config/seismic';
import { buildWorldMap } from './geo';

describe('buildWorldMap', () => {
  it('builds valid SVG paths for sphere, graticule, land, and borders', () => {
    const map = buildWorldMap('global');

    expect(map.spherePath.length).toBeGreaterThan(20);
    expect(map.graticulePath.length).toBeGreaterThan(50);
    expect(map.landPath.length).toBeGreaterThan(500);
    expect(map.bordersPath.length).toBeGreaterThan(200);
  });

  it('projects coordinates cleanly across regional focus presets', () => {
    const { width, height } = UI_LIMITS.mapViewport;

    const globalMap = buildWorldMap('global');
    const sf = globalMap.projectPoint(-122.42, 37.77);
    const tokyo = globalMap.projectPoint(139.69, 35.69);

    expect(sf).not.toBeNull();
    expect(tokyo).not.toBeNull();
    expect(sf?.x).toBeGreaterThan(0);
    expect(sf?.x).toBeLessThan(width);
    expect(tokyo?.y).toBeGreaterThan(0);
    expect(tokyo?.y).toBeLessThan(height);

    const pacificMap = buildWorldMap('pacific');
    const tokyoPacific = pacificMap.projectPoint(139.69, 35.69);
    expect(tokyoPacific).not.toBeNull();
    expect(tokyoPacific?.x).toBeGreaterThan(width * 0.25);
    expect(tokyoPacific?.x).toBeLessThan(width * 0.75);
  });
});
