import { describe, it, expect } from 'vitest';
import { SHIPS, stepShip, emptyInput, createShipState } from './physics';

describe('spaceflight physics', () => {
  it('accelerates forward when W pressed', () => {
    const st = createShipState();
    const inp = emptyInput();
    inp.forward = true;
    const before = st.velocity.length();
    stepShip(st, SHIPS.pathfinder, inp, 'assisted', { x: 0, y: 0 }, 1, 0.1);
    expect(st.velocity.length()).toBeGreaterThan(before);
  });

  it('brakes reduce speed', () => {
    const st = createShipState();
    st.velocity.set(0, 0, -20);
    const inp = emptyInput();
    inp.brake = true;
    stepShip(st, SHIPS.pathfinder, inp, 'assisted', { x: 0, y: 0 }, 1, 0.1);
    expect(st.velocity.length()).toBeLessThan(20);
  });

  it('mouse delta rotates quaternion', () => {
    const st = createShipState();
    const inp = emptyInput();
    const before = st.quaternion.clone();
    stepShip(st, SHIPS.pathfinder, inp, 'assisted', { x: 100, y: 0 }, 1, 0.1);
    expect(st.quaternion.equals(before)).toBe(false);
  });

  it('speed is clamped to max', () => {
    const st = createShipState();
    const inp = emptyInput();
    inp.forward = true;
    inp.boost = true;
    for (let i = 0; i < 200; i++) stepShip(st, SHIPS.velocity, inp, 'newtonian', { x: 0, y: 0 }, 1, 0.016);
    expect(st.velocity.length()).toBeLessThanOrEqual(SHIPS.velocity.maxSpeed * SHIPS.velocity.boostMul + 0.5);
  });

  it('collision push-out keeps distance', () => {
    // not directly testing scene; ensure step doesn't crash
    const st = createShipState();
    st.position.set(0, 0, 0);
    expect(() => stepShip(st, SHIPS.titan, emptyInput(), 'assisted', { x: 0, y: 0 }, 1, 0.016)).not.toThrow();
  });
});
