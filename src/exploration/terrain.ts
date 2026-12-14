import { makeRandom } from '../lib/math';
import type { BodyConfig } from './planets';

/** Simple 2D value noise with fBm. Deterministic per seed. */
export function makeNoise(seed: number) {
  // permutation table seeded
  const perm = new Array(512);
  const r = makeRandom(seed * 997 + 13);
  const p = Array.from({ length: 256 }, (_, i) => i);
  // shuffle
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const grad = (hash: number, x: number, y: number) => {
    const h = hash & 3;
    const u = h < 2 ? x : y;
    const v = h < 2 ? y : x;
    return ((h & 1) ? -u : u) + ((h & 2) ? -2 * v : 2 * v);
  };
  const noise2 = (x: number, y: number) => {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = fade(xf);
    const v = fade(yf);
    const a = perm[X] + Y;
    const b = perm[X + 1] + Y;
    const aa = perm[a];
    const ab = perm[a + 1];
    const ba = perm[b];
    const bb = perm[b + 1];
    const x1 = (1 - u) * grad(aa, xf, yf) + u * grad(ba, xf - 1, yf);
    const x2 = (1 - u) * grad(ab, xf, yf - 1) + u * grad(bb, xf - 1, yf - 1);
    return (1 - v) * x1 + v * x2;
  };

  return (x: number, y: number, octaves = 5, lacunarity = 2, gain = 0.5) => {
    let amp = 1;
    let freq = 1;
    let sum = 0;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += amp * noise2(x * freq, y * freq);
      norm += amp;
      amp *= gain;
      freq *= lacunarity;
    }
    return sum / norm;
  };
}

export type NoiseFn = (x: number, y: number, octaves?: number, lacunarity?: number, gain?: number) => number;
export type Crater = { x: number; z: number; r: number; depth: number };

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

export function makeCraters(cfg: BodyConfig, count: number): Crater[] {
  const r = makeRandom(cfg.terrainSeed * 7 + 99);
  const out: Crater[] = [];
  const range = 95;
  for (let i = 0; i < count; i++) {
    const big = i < count * 0.15;
    out.push({
      x: (r() - 0.5) * range * 2,
      z: (r() - 0.5) * range * 2,
      r: big ? 5 + r() * 8 : 0.7 + r() * 4,
      depth: big ? 0.5 + r() * 0.9 : 0.25 + r() * 0.6,
    });
  }
  return out;
}

/**
 * The single source of truth for surface elevation. Every terrain chunk and
 * every physics query calls this function, so chunk borders share vertices
 * exactly and no seams appear.
 */
export function heightAt(cfg: BodyConfig, noise: NoiseFn, craters: Crater[], x: number, z: number): number {
  const s = cfg.terrainScale;
  const n = noise(x * s, z * s, 5, 2.0, 0.5);
  let h = n * cfg.terrainHeight;

  // Rolling hills.
  h += noise(x * s * 0.45 + 11, z * s * 0.45 - 7, 3, 2.1, 0.55) * cfg.terrainHeight * 0.55;

  // Ridged mountains and scarps. The sharp ridge line reads as rock walls.
  const ridge = 1 - Math.abs(noise(x * s * 2.3 + 50, z * s * 2.3 + 50, 4, 2.2, 0.5));
  h += Math.pow(ridge, 2.2) * cfg.terrainHeight * cfg.ridge * 1.5 - cfg.terrainHeight * cfg.ridge * 0.35;

  // Broad valleys and basins.
  const basin = smooth(0.62 - noise(x * s * 0.7 + 130, z * s * 0.7 - 90, 3, 2.0, 0.55) * 0.6);
  h -= basin * cfg.terrainHeight * cfg.valley * 1.1;

  // Wind-shaped dunes (Titan, and a little on Mars).
  if (cfg.dune > 0) {
    const warp = noise(x * s * 0.8 + 21, z * s * 0.8 + 5, 2, 2, 0.5) * 3;
    h += Math.sin(x * 0.22 + warp) * Math.cos(z * 0.09 + warp * 0.5) * cfg.terrainHeight * cfg.dune * 0.16;
  }

  // Fracture lines in ice (Europa). Very narrow channels, not broad noise.
  if (cfg.cracks > 0) {
    const c1 = 1 - Math.abs(noise(x * s * 1.5 + 77, z * s * 1.5 - 33, 3, 2.0, 0.5));
    const c2 = 1 - Math.abs(noise(x * s * 1.5 - 44, z * s * 1.5 + 91, 3, 2.0, 0.5));
    const line = Math.pow(c1, 18) + Math.pow(c2, 22);
    h -= line * cfg.terrainHeight * cfg.cracks * 0.6;
  }

  // Impact craters with raised rims.
  for (const c of craters) {
    const dx = x - c.x;
    const dz = z - c.z;
    const d2 = dx * dx + dz * dz;
    if (d2 > c.r * c.r * 1.6) continue;
    const d = Math.sqrt(d2);
    if (d < c.r) {
      const t = 1 - d / c.r;
      h -= c.depth * t * t * (3 - 2 * t) * 2.2;
    }
    if (d > c.r * 0.8 && d < c.r * 1.15) {
      const t = 1 - Math.abs(d - c.r * 0.975) / (c.r * 0.175);
      h += c.depth * 0.55 * Math.max(0, t);
    }
  }
  return h;
}

/** Sample height with clamping for collision. */
export function sampleHeight(cfg: BodyConfig, noise: NoiseFn, craters: Crater[], x: number, z: number): number {
  return heightAt(cfg, noise, craters, x, z);
}

/** Check if a point is below terrain (collision). Returns penetration depth (>0 if below). */
export function terrainPenetration(cfg: BodyConfig, noise: NoiseFn, craters: Crater[], x: number, y: number, z: number): number {
  const h = sampleHeight(cfg, noise, craters, x, z);
  return h - y;
}

export type Vec3Tuple = [number, number, number];

/** Surface normal from finite differences. Used for slope limits and tilt. */
export function terrainNormal(
  cfg: BodyConfig,
  noise: NoiseFn,
  craters: Crater[],
  x: number,
  z: number,
  eps = 0.4,
): Vec3Tuple {
  const hl = heightAt(cfg, noise, craters, x - eps, z);
  const hr = heightAt(cfg, noise, craters, x + eps, z);
  const hd = heightAt(cfg, noise, craters, x, z - eps);
  const hu = heightAt(cfg, noise, craters, x, z + eps);
  const nx = hl - hr;
  const nz = hd - hu;
  const ny = 2 * eps;
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

export type Landmark = {
  id: string;
  name: string;
  kind: 'crater' | 'ridge' | 'valley' | 'ice' | 'dune' | 'basin';
  x: number;
  z: number;
  radius: number;
  note: string;
};

/** Deterministic geological landmarks for the discovery journal. */
export function makeLandmarks(cfg: BodyConfig, count = 5): Landmark[] {
  const r = makeRandom(cfg.terrainSeed * 13 + 17);
  const kinds: Landmark['kind'][] =
    cfg.cracks > 0.5 ? ['ice', 'ridge', 'valley', 'basin', 'ice']
      : cfg.dune > 0.5 ? ['dune', 'basin', 'ridge', 'dune', 'crater']
        : ['crater', 'ridge', 'valley', 'basin', 'crater'];
  const notes = [
    'A shallow depression shaped by ancient impacts and slow erosion.',
    'A raised rock wall. Layered rock may record the history of the crust.',
    'A low valley where loose material collects and settles.',
    'A broad basin. Its flat floor suggests infill by dust or ice.',
    'A ridge line. The sharp crest shows material that resisted erosion.',
  ];
  const out: Landmark[] = [];
  for (let i = 0; i < count; i++) {
    const angle = r() * Math.PI * 2;
    const dist = 18 + r() * 60;
    out.push({
      id: `lm${i}`,
      name: cfg.landmarkNames[i % cfg.landmarkNames.length],
      kind: kinds[i % kinds.length],
      x: Math.cos(angle) * dist,
      z: Math.sin(angle) * dist,
      radius: 3 + r() * 4,
      note: notes[i % notes.length],
    });
  }
  return out;
}
