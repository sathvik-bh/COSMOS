import * as THREE from 'three';
import { makeRandom } from '../lib/math';
import type { BodyConfig } from './planets';
import type { Quality } from '../lib/quality';

/**
 * Surface textures are generated in code from small seeded noise fields.
 * No third-party image assets are used, so the project owns every texture
 * and can tile it without licence restrictions.
 */

type Color = { r: number; g: number; b: number };

function parseHex(hex: string): Color {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function mix(a: Color, b: Color, t: number): Color {
  return {
    r: Math.round(a.r + (b.r - a.r) * t),
    g: Math.round(a.g + (b.g - a.g) * t),
    b: Math.round(a.b + (b.b - a.b) * t),
  };
}

function makeValueNoise(seed: number, size: number) {
  const r = makeRandom(seed);
  const grid = new Float32Array(size * size);
  for (let i = 0; i < grid.length; i++) grid[i] = r();
  const at = (x: number, y: number) => grid[((y + size) % size) * size + ((x + size) % size)];
  return (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const a = at(xi, yi) * (1 - u) + at(xi + 1, yi) * u;
    const b = at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u;
    return a * (1 - v) + b * v;
  };
}

function fbm(noise: (x: number, y: number) => number, x: number, y: number, octaves = 4) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += noise(x * freq, y * freq) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

function normalCanvas(height: Float32Array, size: number, strength: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const at = (x: number, y: number) => height[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      const i = (y * size + x) * 4;
      img.data[i] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      img.data[i + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      img.data[i + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

export type SurfaceTextures = {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  dispose: () => void;
};

export function makeSurfaceTextures(cfg: BodyConfig, quality: Quality): SurfaceTextures | null {
  if (typeof document === 'undefined') return null;
  const size = quality === 'low' ? 128 : quality === 'medium' ? 256 : 512;
  const base = parseHex(cfg.groundColor);
  const rock = parseHex(cfg.rockColor);
  const ice = parseHex(cfg.iceColor ?? '#e8f4ff');
  const seed = cfg.terrainSeed;
  const noise = makeValueNoise(seed * 3 + 1, 64);
  const detail = makeValueNoise(seed * 7 + 5, 128);
  const r = makeRandom(seed * 11 + 3);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  // Craters / pocks, scaled to the texture.
  const pocks = Array.from({ length: 26 }, () => ({
    x: r() * size,
    y: r() * size,
    rad: 3 + r() * (size * 0.06),
    depth: 0.25 + r() * 0.5,
  }));

  // Europa fractures.
  const fractures = Array.from({ length: 14 }, () => ({
    x0: r() * size,
    y0: r() * size,
    a: r() * Math.PI,
    len: size * (0.25 + r() * 0.6),
    w: 0.6 + r() * 1.4,
  }));

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 8;
      const ny = (y / size) * 8;
      const n = fbm(noise, nx, ny, 4);
      const d = fbm(detail, nx * 3, ny * 3, 3);
      let tone = n * 0.75 + d * 0.25;
      let col = mix(base, rock, Math.max(0, Math.min(1, (tone - 0.35) * 1.6)));

      // Body-specific colour shifts.
      if (cfg.id === 'mars') {
        col = mix(col, { r: 210, g: 120, b: 70 }, Math.max(0, d - 0.55) * 0.8);
        col = mix(col, { r: 90, g: 45, b: 30 }, Math.max(0, 0.4 - d) * 0.6);
      } else if (cfg.id === 'titan') {
        const band = Math.sin(y * 0.06 + n * 6) * 0.5 + 0.5;
        col = mix(col, { r: 150, g: 110, b: 70 }, band * 0.25);
      } else if (cfg.id === 'europa') {
        col = mix(col, ice, 0.35 + d * 0.3);
      } else if (cfg.id === 'mercury') {
        col = mix(col, { r: 60, g: 60, b: 60 }, Math.max(0, 0.45 - d) * 0.8);
      }

      // Craters darken the centre and brighten the rim.
      let h = tone;
      for (const p of pocks) {
        const dx = x - p.x;
        const dy = y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < p.rad) {
          const t = 1 - dist / p.rad;
          col = mix(col, { r: 25, g: 25, b: 28 }, t * p.depth * 0.7);
          h -= t * p.depth * 0.35;
        } else if (dist < p.rad * 1.2) {
          const t = 1 - Math.abs(dist - p.rad * 1.05) / (p.rad * 0.15);
          col = mix(col, { r: 220, g: 220, b: 210 }, Math.max(0, t) * p.depth * 0.25);
          h += Math.max(0, t) * p.depth * 0.2;
        }
      }

      // Europa: rust-red mineral stains along fractures.
      if (cfg.cracks > 0.5) {
        for (const f of fractures) {
          const px = x - f.x0;
          const py = y - f.y0;
          const along = px * Math.cos(f.a) + py * Math.sin(f.a);
          const across = Math.abs(-px * Math.sin(f.a) + py * Math.cos(f.a));
          if (along > -6 && along < f.len && across < f.w) {
            const edge = 1 - across / f.w;
            col = mix(col, { r: 155, g: 95, b: 78 }, edge * 0.55);
            h -= edge * 0.22;
          }
        }
      }

      heights[y * size + x] = h;
      const i = (y * size + x) * 4;
      img.data[i] = col.r;
      img.data[i + 1] = col.g;
      img.data[i + 2] = col.b;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const normalMap = new THREE.CanvasTexture(normalCanvas(heights, size, size * 0.06));
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;

  return {
    map,
    normalMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
    },
  };
}
