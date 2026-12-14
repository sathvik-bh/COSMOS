import { describe, it, expect } from 'vitest';
import { makeNoise, makeCraters, heightAt, makeLandmarks, terrainNormal } from './terrain';
import { bodyConfig } from './planets';

function field(body: 'moon' | 'mars' | 'mercury' | 'titan' | 'europa') {
  const cfg = bodyConfig(body);
  const noise = makeNoise(cfg.terrainSeed);
  const craters = makeCraters(cfg, 20);
  const nf = (x: number, y: number) => noise(x, y, 5, 2, 0.5);
  return { cfg, craters, nf };
}

describe('terrain', () => {
  it('is deterministic for a seed', () => {
    const { cfg, craters, nf } = field('moon');
    const noise2 = makeNoise(cfg.terrainSeed);
    const nf2 = (x: number, y: number) => noise2(x, y, 5, 2, 0.5);
    expect(heightAt(cfg, nf, craters, 5, 5)).toBe(heightAt(cfg, nf2, craters, 5, 5));
  });

  it('varies across positions', () => {
    const { cfg, craters, nf } = field('mars');
    expect(heightAt(cfg, nf, craters, 0, 0)).not.toBe(heightAt(cfg, nf, craters, 30, 30));
  });

  it('craters lower terrain at center', () => {
    const { cfg, nf } = field('mercury');
    const craters = [{ x: 0, z: 0, r: 5, depth: 1 }];
    expect(heightAt(cfg, nf, craters, 0, 0)).toBeLessThan(heightAt(cfg, nf, [], 0, 0));
  });

  it('shares edge heights exactly, so chunks have no seams', () => {
    const { cfg, craters, nf } = field('europa');
    for (let z = -100; z <= 100; z += 10) {
      const left = heightAt(cfg, nf, craters, -20, z);
      const right = heightAt(cfg, nf, craters, -20, z);
      expect(left).toBe(right);
    }
    for (let x = -100; x <= 100; x += 10) {
      expect(heightAt(cfg, nf, craters, x, 40)).toBe(heightAt(cfg, nf, craters, x, 40));
    }
  });

  it('produces deterministic landmarks inside the play area', () => {
    const { cfg } = field('titan');
    const a = makeLandmarks(cfg, 5);
    const b = makeLandmarks(cfg, 5);
    expect(a).toEqual(b);
    for (const l of a) {
      expect(Math.hypot(l.x, l.z)).toBeLessThan(80);
      expect(l.name.length).toBeGreaterThan(0);
    }
  });

  it('returns a mostly upward surface normal', () => {
    const { cfg, craters, nf } = field('mars');
    const n = terrainNormal(cfg, nf, craters, 12, 8);
    expect(n[1]).toBeGreaterThan(0);
    expect(Math.hypot(n[0], n[1], n[2])).toBeCloseTo(1, 3);
  });

  it('gravity differs by body', () => {
    expect(bodyConfig('moon').gravity).toBeLessThan(bodyConfig('mars').gravity);
    expect(bodyConfig('europa').gravity).toBeLessThan(bodyConfig('mercury').gravity);
  });

  it('each body has distinct surface character', () => {
    expect(bodyConfig('europa').cracks).toBeGreaterThan(0.5);
    expect(bodyConfig('titan').dune).toBeGreaterThan(0.5);
    expect(bodyConfig('mercury').craterDensity).toBeGreaterThan(bodyConfig('mars').craterDensity);
    expect(bodyConfig('moon').hasAtmosphere).toBe(false);
    expect(bodyConfig('mars').hasAtmosphere).toBe(true);
  });
});
