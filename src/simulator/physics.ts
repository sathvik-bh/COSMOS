import * as THREE from 'three';

export type ShipClass = 'pathfinder' | 'velocity' | 'titan';

export type ShipSpec = {
  id: ShipClass;
  name: string;
  accel: number;
  boostMul: number;
  maxSpeed: number;
  turnRate: number;
  rollRate: number;
  brake: number;
  stability: number; // 0..1, how much assisted damping
};

export const SHIPS: Record<ShipClass, ShipSpec> = {
  pathfinder: {
    id: 'pathfinder',
    name: 'Pathfinder',
    accel: 14,
    boostMul: 1.6,
    maxSpeed: 40,
    turnRate: 1.6,
    rollRate: 2.2,
    brake: 6,
    stability: 0.85,
  },
  velocity: {
    id: 'velocity',
    name: 'Velocity',
    accel: 22,
    boostMul: 2.4,
    maxSpeed: 68,
    turnRate: 2.0,
    rollRate: 2.8,
    brake: 4,
    stability: 0.55,
  },
  titan: {
    id: 'titan',
    name: 'Titan',
    accel: 8,
    boostMul: 1.3,
    maxSpeed: 28,
    turnRate: 0.9,
    rollRate: 1.2,
    brake: 9,
    stability: 0.95,
  },
};

export type FlightMode = 'assisted' | 'newtonian';

export type InputState = {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  rollLeft: boolean;
  rollRight: boolean;
  boost: boolean;
  brake: boolean;
};

export const emptyInput = (): InputState => ({
  forward: false,
  backward: false,
  left: false,
  right: false,
  up: false,
  down: false,
  rollLeft: false,
  rollRight: false,
  boost: false,
  brake: false,
});

export type ShipState = {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  quaternion: THREE.Quaternion;
  angular: THREE.Vector3; // local angular velocity
};

export function createShipState(): ShipState {
  return {
    position: new THREE.Vector3(0, 0, 8),
    velocity: new THREE.Vector3(0, 0, 0),
    quaternion: new THREE.Quaternion(),
    angular: new THREE.Vector3(0, 0, 0),
  };
}

const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();
const _q = new THREE.Quaternion();


export function stepShip(
  state: ShipState,
  spec: ShipSpec,
  input: InputState,
  mode: FlightMode,
  mouseDelta: { x: number; y: number },
  sensitivity: number,
  dt: number,
  assistedDamping = true,
) {
  const dtc = Math.min(dt, 0.05);

  // Mouse look -> yaw/pitch as angular velocity impulse.
  const yawInput = -mouseDelta.x * sensitivity;
  const pitchInput = -mouseDelta.y * sensitivity;
  state.angular.y += yawInput * 2.5 * dtc; // yaw
  state.angular.x += pitchInput * 2.5 * dtc; // pitch

  // Keyboard yaw/roll.
  if (input.left) state.angular.y += spec.turnRate * dtc;
  if (input.right) state.angular.y -= spec.turnRate * dtc;
  if (input.rollLeft) state.angular.z += spec.rollRate * dtc;
  if (input.rollRight) state.angular.z -= spec.rollRate * dtc;

  // Damping.
  const damp = mode === 'assisted' ? 0.92 : 0.985;
  if (assistedDamping) {
    state.angular.multiplyScalar(Math.pow(damp, dtc * 60));
  } else {
    state.angular.multiplyScalar(Math.pow(0.992, dtc * 60));
  }

  // Apply angular to quaternion.
  const angMag = state.angular.length();
  if (angMag > 1e-6) {
    _q.setFromAxisAngle(state.angular.clone().normalize(), angMag * dtc);
    state.quaternion.multiply(_q);
    state.quaternion.normalize();
  }

  // Thrust direction.
  _fwd.set(0, 0, -1).applyQuaternion(state.quaternion); // forward (local -Z)
  _right.set(1, 0, 0).applyQuaternion(state.quaternion);
  _up.set(0, 1, 0).applyQuaternion(state.quaternion);

  const boost = input.boost ? spec.boostMul : 1;
  const accel = spec.accel * boost;
  const thrust = new THREE.Vector3();
  if (input.forward) thrust.addScaledVector(_fwd, accel);
  if (input.backward) thrust.addScaledVector(_fwd, -accel * 0.6);
  if (input.up) thrust.addScaledVector(_up, accel * 0.7);
  if (input.down) thrust.addScaledVector(_up, -accel * 0.7);

  // Inertia: velocity += thrust * dt
  state.velocity.addScaledVector(thrust, dtc);

  // Braking / stabilize.
  if (input.brake) {
    const speed = state.velocity.length();
    if (speed > 0.001) {
      const decel = Math.min(spec.brake * dtc, speed);
      state.velocity.normalize().multiplyScalar(speed - decel * (mode === 'assisted' ? 3 : 1));
      if (state.velocity.length() < 0.001) state.velocity.set(0, 0, 0);
    }
    // assisted stabilization: kill angular
    if (mode === 'assisted') state.angular.multiplyScalar(0.5);
  }

  // Assisted flight: auto-damp velocity slightly for control.
  if (mode === 'assisted') {
    state.velocity.multiplyScalar(Math.pow(0.995, dtc * 60));
  }

  // Speed clamp.
  const maxS = spec.maxSpeed * (input.boost ? spec.boostMul : 1);
  const sp = state.velocity.length();
  if (sp > maxS) state.velocity.multiplyScalar(maxS / sp);

  // Position update.
  state.position.addScaledVector(state.velocity, dtc);
}

export function shipForward(q: THREE.Quaternion, out = new THREE.Vector3()) {
  return out.set(0, 0, -1).applyQuaternion(q);
}

export function distance(a: THREE.Vector3, b: THREE.Vector3) {
  return a.distanceTo(b);
}
