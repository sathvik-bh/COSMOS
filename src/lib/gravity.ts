/**
 * N-body gravity with fourth-order Runge–Kutta integration. Units are
 * arbitrary: G = 1 and masses are chosen so an orbit takes a few seconds on
 * screen. RK4 keeps a circular orbit stable for many periods, which is what
 * makes the sandbox educational rather than decorative.
 */

export type GravityBody = {
  id: string;
  mass: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
};

export type PresetId = 'earth-moon' | 'binary' | 'three-body' | 'planet-star';

export const G = 1;

/** Softening keeps close encounters finite. */
const SOFTENING = 0.35;

type Deriv = [number, number, number, number];

export function accelerations(bodies: GravityBody[]) {
  const acc = bodies.map(() => ({ ax: 0, ay: 0 }));
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const dx = bodies[j].x - bodies[i].x;
      const dy = bodies[j].y - bodies[i].y;
      const r2 = dx * dx + dy * dy + SOFTENING;
      const inv = 1 / (r2 * Math.sqrt(r2));
      acc[i].ax += G * bodies[j].mass * dx * inv;
      acc[i].ay += G * bodies[j].mass * dy * inv;
      acc[j].ax -= G * bodies[i].mass * dx * inv;
      acc[j].ay -= G * bodies[i].mass * dy * inv;
    }
  }
  return acc;
}

const stateOf = (b: GravityBody[]): Deriv[] => b.map((p) => [p.x, p.y, p.vx, p.vy]);

function derivatives(state: Deriv[], masses: number[]): Deriv[] {
  const acc = state.map(() => ({ ax: 0, ay: 0 }));
  for (let i = 0; i < state.length; i++) {
    for (let j = i + 1; j < state.length; j++) {
      const dx = state[j][0] - state[i][0];
      const dy = state[j][1] - state[i][1];
      const r2 = dx * dx + dy * dy + SOFTENING;
      const inv = 1 / (r2 * Math.sqrt(r2));
      acc[i].ax += G * masses[j] * dx * inv;
      acc[i].ay += G * masses[j] * dy * inv;
      acc[j].ax -= G * masses[i] * dx * inv;
      acc[j].ay -= G * masses[i] * dy * inv;
    }
  }
  return state.map((s, i) => [s[2], s[3], acc[i].ax, acc[i].ay]);
}

/** One RK4 step, mutating the bodies in place. */
export function step(bodies: GravityBody[], dt: number) {
  const masses = bodies.map((b) => b.mass);
  const s0 = stateOf(bodies);
  const k1 = derivatives(s0, masses);
  const s1 = s0.map((s, i) => s.map((v, k) => v + (dt / 2) * k1[i][k]) as Deriv);
  const k2 = derivatives(s1, masses);
  const s2 = s0.map((s, i) => s.map((v, k) => v + (dt / 2) * k2[i][k]) as Deriv);
  const k3 = derivatives(s2, masses);
  const s3 = s0.map((s, i) => s.map((v, k) => v + dt * k3[i][k]) as Deriv);
  const k4 = derivatives(s3, masses);

  bodies.forEach((body, i) => {
    for (let k = 0; k < 4; k++) {
      s0[i][k] += (dt / 6) * (k1[i][k] + 2 * k2[i][k] + 2 * k3[i][k] + k4[i][k]);
    }
    body.x = s0[i][0];
    body.y = s0[i][1];
    body.vx = s0[i][2];
    body.vy = s0[i][3];
  });
}

/** Speed for a circular orbit at `radius` around `mass`. */
export const circularSpeed = (mass: number, radius: number) => Math.sqrt((G * mass) / radius);

export const totalEnergy = (bodies: GravityBody[]) => {
  let kinetic = 0;
  let potential = 0;
  for (let i = 0; i < bodies.length; i++) {
    kinetic += 0.5 * bodies[i].mass * (bodies[i].vx ** 2 + bodies[i].vy ** 2);
    for (let j = i + 1; j < bodies.length; j++) {
      const dx = bodies[j].x - bodies[i].x;
      const dy = bodies[j].y - bodies[i].y;
      potential -= (G * bodies[i].mass * bodies[j].mass) / Math.sqrt(dx * dx + dy * dy + SOFTENING);
    }
  }
  return kinetic + potential;
};

const palette = ['#9cc7ff', '#ffd6a5', '#c3b5ff', '#8de8d0', '#ffb3c7', '#e8e2c9'];

let seq = 0;
const mk = (mass: number, x: number, y: number, vx: number, vy: number, color?: string): GravityBody => ({
  id: `b${seq++}`,
  mass,
  x,
  y,
  vx,
  vy,
  color: color ?? palette[seq % palette.length],
});

export function makePreset(id: PresetId): GravityBody[] {
  seq = 0;
  switch (id) {
    case 'earth-moon': {
      const mass = 320;
      const moon = 4;
      const r = 10;
      // Relative speed for a circular orbit, split between the two bodies so
      // the barycentre stays at the origin.
      const vRel = circularSpeed(mass + moon, r);
      return [
        mk(mass, 0, 0, 0, (-vRel * moon) / (mass + moon), '#7fb6ff'),
        mk(moon, r, 0, 0, (vRel * mass) / (mass + moon), '#d9dce4'),
      ];
    }
    case 'binary': {
      const mass = 220;
      const sep = 9;
      const v = Math.sqrt((G * mass) / (2 * sep));
      return [mk(mass, -sep / 2, 0, 0, -v, '#ffd39c'), mk(mass, sep / 2, 0, 0, v, '#9cc7ff')];
    }
    case 'three-body': {
      const mass = 160;
      const r = 10;
      const v = Math.sqrt((G * mass) / (Math.sqrt(3) * r));
      return [0, 1, 2].map((i) => {
        const angle = (i / 3) * Math.PI * 2 + Math.PI / 2;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        return mk(mass, x, y, -Math.sin(angle) * v, Math.cos(angle) * v, palette[i]);
      });
    }
    case 'planet-star':
    default: {
      const star = 620;
      const planet = 14;
      const r = 14;
      const v = circularSpeed(star + planet, r);
      return [
        mk(star, 0, 0, 0, 0, '#ffcf8a'),
        mk(planet, r, 0, 0, v, '#8fc0ff'),
        mk(2, r + 2.6, 0, 0, v + circularSpeed(planet, 2.6) * 0.9, '#e4e7ef'),
      ];
    }
  }
}
