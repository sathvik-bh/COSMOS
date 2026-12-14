export type Quality = 'low' | 'medium' | 'high' | 'ultra';

export const QUALITY_LABEL: Record<Quality, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  ultra: 'Ultra',
};

export const QUALITY_DPR: Record<Quality, [number, number]> = {
  low: [0.55, 0.8],
  medium: [0.75, 1.2],
  high: [0.9, 1.5],
  ultra: [1, 2],
};

/** Particle and geometry budgets per quality tier. */
export const BUDGET = {
  low: { stars: 2200, galaxy: 5000, nebula: 12, dust: 220, segments: 48, shadow: false },
  medium: { stars: 4200, galaxy: 9000, nebula: 20, dust: 380, segments: 72, shadow: false },
  high: { stars: 6500, galaxy: 16000, nebula: 30, dust: 600, segments: 96, shadow: false },
  ultra: { stars: 8200, galaxy: 20000, nebula: 36, dust: 800, segments: 112, shadow: true },
} as const;

/** Terrain, particle and shadow budgets for the planetary surface scene. */
export const SURFACE_BUDGET = {
  low: { chunkRes: 12, rockCount: 110, sampleCount: 8, stars: 800, shadow: false, maxDpr: 1, dust: 120 },
  medium: { chunkRes: 20, rockCount: 220, sampleCount: 12, stars: 1500, shadow: false, maxDpr: 1.35, dust: 260 },
  high: { chunkRes: 32, rockCount: 380, sampleCount: 18, stars: 2500, shadow: true, maxDpr: 1.75, dust: 480 },
  ultra: { chunkRes: 44, rockCount: 560, sampleCount: 22, stars: 3200, shadow: true, maxDpr: 2, dust: 720 },
} as const;

export const SURFACE_QUALITIES: Quality[] = ['low', 'medium', 'high', 'ultra'];

/** A sensible starting tier: phones and low-core laptops start lower. */
export function detectQuality(): Quality {
  if (typeof window === 'undefined') return 'high';
  const narrow = window.innerWidth < 768;
  const cores = navigator.hardwareConcurrency ?? 4;
  if (narrow || cores <= 4) return 'low';
  if (cores <= 8) return 'medium';
  return 'high';
}

/** Cap the device pixel ratio so a 4K display does not render 4× the pixels. */
export function dprFor(q: Quality) {
  const [lo, hi] = QUALITY_DPR[q];
  if (typeof window === 'undefined') return hi;
  return Math.min(Math.max(window.devicePixelRatio || 1, lo), hi);
}
