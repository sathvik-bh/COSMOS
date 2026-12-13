import * as THREE from 'three';

/**
 * Small procedural textures for particles and glows. Drawing them on a canvas
 * keeps the project free of extra image assets and avoids PNG loading costs.
 */

const cache = new Map<string, THREE.Texture>();

function canvas(size: number) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

export function starTexture() {
  const hit = cache.get('star');
  if (hit) return hit;
  const size = 64;
  const c = canvas(size);
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.55, 'rgba(210,225,255,0.25)');
  g.addColorStop(1, 'rgba(180,200,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set('star', tex);
  return tex;
}

export function glowTexture() {
  const hit = cache.get('glow');
  if (hit) return hit;
  const size = 256;
  const c = canvas(size);
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.12, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.32, 'rgba(255,240,215,0.22)');
  g.addColorStop(0.62, 'rgba(160,190,255,0.06)');
  g.addColorStop(1, 'rgba(120,160,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set('glow', tex);
  return tex;
}

/** A small spiral galaxy, painted once and reused as a sprite. */
export function galaxyTexture() {
  const hit = cache.get('galaxy');
  if (hit) return hit;
  const size = 256;
  const c = canvas(size);
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  ctx.globalCompositeOperation = 'lighter';
  const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.22);
  core.addColorStop(0, 'rgba(255,248,230,1)');
  core.addColorStop(0.35, 'rgba(255,226,190,0.55)');
  core.addColorStop(1, 'rgba(255,200,160,0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, size, size);

  for (let arm = 0; arm < 2; arm++) {
    for (let i = 0; i < 220; i++) {
      const t = i / 220;
      const angle = arm * Math.PI + t * 3.4;
      const r = size * 0.07 + t * size * 0.4;
      const jitter = (Math.random() - 0.5) * size * 0.09 * (1 - t * 0.4);
      const x = cx + Math.cos(angle) * r + jitter;
      const y = cy + Math.sin(angle) * r * 0.72 + jitter * 0.6;
      const alpha = 0.5 * (1 - t) + 0.05;
      const rad = 0.6 + Math.random() * 1.6;
      ctx.fillStyle = `rgba(${180 + (arm ? 20 : 0)},${205 + (arm ? 10 : 0)},255,${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set('galaxy', tex);
  return tex;
}
