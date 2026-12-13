import { describe, expect, it } from 'vitest';
import { circularSpeed, makePreset, step, totalEnergy } from './gravity';

describe('gravity integration', () => {
  it('keeps a circular orbit at a steady radius', () => {
    const bodies = makePreset('earth-moon');
    const r0 = Math.hypot(bodies[1].x - bodies[0].x, bodies[1].y - bodies[0].y);
    for (let i = 0; i < 4000; i++) step(bodies, 0.004);
    const r1 = Math.hypot(bodies[1].x - bodies[0].x, bodies[1].y - bodies[0].y);
    expect(Math.abs(r1 - r0) / r0).toBeLessThan(0.02);
  });

  it('conserves energy over a long run', () => {
    const bodies = makePreset('planet-star');
    const e0 = totalEnergy(bodies);
    for (let i = 0; i < 3000; i++) step(bodies, 0.004);
    const e1 = totalEnergy(bodies);
    expect(Math.abs((e1 - e0) / e0)).toBeLessThan(0.005);
  });

  it('keeps the centre of mass still for the three-body preset', () => {
    const bodies = makePreset('three-body');
    const momentum = () =>
      bodies.reduce(
        (acc, b) => ({ x: acc.x + b.mass * b.vx, y: acc.y + b.mass * b.vy }),
        { x: 0, y: 0 },
      );
    const p0 = momentum();
    for (let i = 0; i < 1500; i++) step(bodies, 0.004);
    const p1 = momentum();
    expect(Math.abs(p1.x - p0.x)).toBeLessThan(0.5);
    expect(Math.abs(p1.y - p0.y)).toBeLessThan(0.5);
  });

  it('gives the circular speed for a known radius', () => {
    expect(circularSpeed(100, 4)).toBeCloseTo(5);
  });
});

describe('presets', () => {
  it('all presets contain at least two bodies with positive mass', () => {
    (['earth-moon', 'binary', 'three-body', 'planet-star'] as const).forEach((id) => {
      const bodies = makePreset(id);
      expect(bodies.length).toBeGreaterThanOrEqual(2);
      bodies.forEach((b) => expect(b.mass).toBeGreaterThan(0));
    });
  });

  it('three-body preset gives each body a velocity', () => {
    const bodies = makePreset('three-body');
    bodies.forEach((b) => expect(Math.hypot(b.vx, b.vy)).toBeGreaterThan(0));
  });
});
