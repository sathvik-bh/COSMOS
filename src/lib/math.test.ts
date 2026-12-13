import { describe, expect, it } from 'vitest';
import { clamp, easeOutCubic, logPosition, range, smoothstep } from './math';
import { scaleMax, scaleMin, scaleSteps } from '../data/scale';

describe('scroll math', () => {
  it('clamps to the 0–1 window', () => {
    expect(range(0.5, 0.2, 0.8)).toBeCloseTo(0.5);
    expect(range(-1, 0, 1)).toBe(0);
    expect(range(2, 0, 1)).toBe(1);
    expect(clamp(4, 0, 3)).toBe(3);
  });

  it('eases without overshoot', () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(0.5)).toBeLessThan(1);
    expect(smoothstep(0.5)).toBeCloseTo(0.5);
  });

  it('places the scale ladder on a log axis', () => {
    expect(logPosition(scaleMin, scaleMin, scaleMax)).toBe(0);
    expect(logPosition(scaleMax, scaleMin, scaleMax)).toBe(1);
    expect(logPosition(1e20, scaleMin, scaleMax)).toBeGreaterThan(0.5);
  });

  it('has ten unique steps and ends at the observable universe', () => {
    expect(scaleSteps).toHaveLength(10);
    expect(new Set(scaleSteps.map((s) => s.id)).size).toBe(10);
    expect(scaleSteps[scaleSteps.length - 1].sizeM).toBe(scaleMax);
    scaleSteps.forEach((s) => expect(s.sizeLabel.length).toBeGreaterThan(0));
  });
});
