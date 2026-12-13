export type Quality = 'low' | 'medium' | 'high';

export const QUALITY_LABEL: Record<Quality, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export const QUALITY_DPR: Record<Quality, [number, number]> = {
  low: [0.7, 1],
  medium: [0.9, 1.35],
  high: [1, 1.75],
};

/** Particle and geometry budgets per quality tier. */
export const BUDGET = {
  low: { stars: 2200, galaxy: 5000, nebula: 12, dust: 220, segments: 48, shadow: false },
  medium: { stars: 4200, galaxy: 9000, nebula: 20, dust: 380, segments: 72, shadow: false },
  high: { stars: 6500, galaxy: 16000, nebula: 30, dust: 600, segments: 96, shadow: false },
} as const;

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
