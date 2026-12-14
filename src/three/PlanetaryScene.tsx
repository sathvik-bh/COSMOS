import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { type BodyConfig, type PlanetBody, bodyConfig } from '../exploration/planets';
import {
  heightAt,
  makeCraters,
  makeLandmarks,
  makeNoise,
  terrainNormal,
  type Crater,
  type Landmark,
  type NoiseFn,
} from '../exploration/terrain';
import { classifyMaterial, sampleName } from '../exploration/scanner';
import { makeSurfaceTextures } from '../exploration/textures';
import { audio } from '../lib/audio';
import { SURFACE_BUDGET, type Quality } from '../lib/quality';
import { Starfield } from './Starfield';

type Props = {
  quality: Quality;
  reduced: boolean;
  body: PlanetBody;
  landing: boolean;
  paused: boolean;
  onLandingDone: () => void;
  onHud: (h: unknown) => void;
  onMission: (id: string) => void;
  onCollect: (sample: { id: string; name: string; material: string }) => void;
  onDiscover: (landmark: Landmark) => void;
};

const TERRAIN_SIZE = 200;
const CHUNK = 40;
const HALF = TERRAIN_SIZE / 2;

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

function buildChunkGeometry(cfg: BodyConfig, noise: NoiseFn, craters: Crater[], cx: number, cz: number, res: number) {
  const geo = new THREE.PlaneGeometry(CHUNK, CHUNK, res, res);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const wx = cx + pos.getX(i);
    const wz = cz + pos.getZ(i);
    pos.setY(i, heightAt(cfg, noise, craters, wx, wz));
  }
  geo.computeVertexNormals();
  return geo;
}

function ChunkedTerrain({
  cfg,
  noise,
  craters,
  res,
  material,
}: {
  cfg: BodyConfig;
  noise: NoiseFn;
  craters: Crater[];
  res: number;
  material: THREE.Material;
}) {
  const geometries = useMemo(() => {
    const out: THREE.BufferGeometry[] = [];
    const half = (TERRAIN_SIZE - CHUNK) / 2;
    for (let ix = 0; ix < 5; ix++) {
      for (let iz = 0; iz < 5; iz++) {
        out.push(buildChunkGeometry(cfg, noise, craters, -half + ix * CHUNK, -half + iz * CHUNK, res));
      }
    }
    return out;
  }, [cfg, noise, craters, res]);

  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);

  return (
    <>
      {geometries.map((geo, i) => (
        <mesh key={i} geometry={geo} material={material} castShadow receiveShadow frustumCulled />
      ))}
    </>
  );
}

function LandmarkBeacons({ landmarks, discovered }: { landmarks: Landmark[]; discovered: Set<string> }) {
  return (
    <>
      {landmarks.map((l) => {
        const glow = discovered.has(l.id);
        return (
          <group key={l.id} position={[l.x, 0, l.z]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
              <ringGeometry args={[l.radius * 0.8, l.radius, 32]} />
              <meshBasicMaterial
                color={glow ? '#00ffaa' : '#ffcc44'}
                transparent
                opacity={glow ? 0.45 : 0.28}
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh position={[0, 2.4, 0]}>
              <cylinderGeometry args={[0.035, 0.035, 4.8, 6]} />
              <meshBasicMaterial color={glow ? '#00ffaa' : '#ffcc44'} transparent opacity={0.35} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}

function DistantRidges({ cfg, noise, craters }: { cfg: BodyConfig; noise: NoiseFn; craters: Crater[] }) {
  const ridges = useMemo(() => {
    const out: { x: number; z: number; h: number; r: number }[] = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + 0.2;
      const dist = 120 + (i % 4) * 12;
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;
      out.push({ x, z, h: 16 + ((i * 7) % 5) * 6, r: 14 + (i % 3) * 6 });
    }
    return out;
  }, []);

  return (
    <>
      {ridges.map((r, i) => (
        <mesh key={i} position={[r.x, heightAt(cfg, noise, craters, r.x, r.z) + r.h / 2 - 3, r.z]}>
          <coneGeometry args={[r.r, r.h, 5, 1]} />
          <meshStandardMaterial color={cfg.rockColor} roughness={1} metalness={0} />
        </mesh>
      ))}
    </>
  );
}

export function PlanetaryScene(props: Props) {
  const { quality, reduced, body, landing, paused, onLandingDone, onHud, onMission, onCollect, onDiscover } = props;
  const cfg = bodyConfig(body);
  const budget = SURFACE_BUDGET[quality];
  const { gl, camera } = useThree();

  const noise = useMemo(() => makeNoise(cfg.terrainSeed), [cfg.terrainSeed]);
  const noiseFn = useMemo<NoiseFn>(() => (x, y) => noise(x, y, 5, 2.0, 0.5), [noise]);
  const craters = useMemo(() => makeCraters(cfg, Math.round(cfg.craterDensity * 40)), [cfg]);
  const hFn = useMemo<NoiseFn>(
    () => (x, z) => heightAt(cfg, noiseFn, craters, x, z),
    [cfg, noiseFn, craters],
  );

  // Shared surface material and generated textures.
  const surface = useMemo(() => {
    const tex = makeSurfaceTextures(cfg, quality);
    const m = new THREE.MeshStandardMaterial({
      color: tex ? '#ffffff' : cfg.groundColor,
      roughness: cfg.id === 'europa' ? 0.55 : 0.96,
      metalness: cfg.id === 'europa' ? 0.08 : 0.02,
    });
    if (tex) {
      tex.map.repeat.set(2.2, 2.2);
      m.map = tex.map;
      // Low tier skips the normal map: it is the most expensive texture sample
      // on software renderers and adds little at that resolution.
      if (quality !== 'low') {
        tex.normalMap.repeat.set(2.2, 2.2);
        m.normalMap = tex.normalMap;
        m.normalScale.set(0.85, 0.85);
      }
    }
    return { material: m, tex };
  }, [cfg, quality]);

  useEffect(
    () => () => {
      surface.material.dispose();
      surface.tex?.dispose();
    },
    [surface],
  );

  const [camMode, setCamMode] = useState<'first' | 'third'>('third');
  const camModeRef = useRef(camMode);
  useEffect(() => {
    camModeRef.current = camMode;
  }, [camMode]);

  const [headlights, setHeadlights] = useState(false);
  const headlightsRef = useRef(false);
  const flashlightOn = useRef(false);

  const player = useRef({
    pos: new THREE.Vector3(0, 0, 0),
    vel: new THREE.Vector3(),
    yaw: 0,
    pitch: 0,
    onGround: true,
    walk: 0,
  });
  const rover = useRef({
    pos: new THREE.Vector3(12, 0, 8),
    yaw: 0,
    speed: 0,
    steer: 0,
    spin: 0,
    inRover: false,
  });
  const shipPos = useRef(new THREE.Vector3(0, 0, -6));
  const landingRef = useRef({ active: landing, t: 0, done: false });
  const prevLanding = useRef(landing);

  const input = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
    jump: false,
    sprint: false,
    interact: false,
    returnShip: false,
  });
  const mouse = useRef({ x: 0, y: 0 });
  const pointerLocked = useRef(false);

  const astroGroup = useRef<THREE.Group>(null);
  const roverGroup = useRef<THREE.Group>(null);
  const roverTilt = useRef<THREE.Group>(null);
  const shipGroup = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Group>(null);
  const rightLeg = useRef<THREE.Group>(null);
  const wheelRefs = useRef<(THREE.Group | null)[]>([]);
  const legRefs = useRef<(THREE.Group | null)[]>([]);
  const utilityLight = useRef<THREE.SpotLight>(null);
  const utilityTarget = useRef<THREE.Object3D>(null);
  const entryGlow = useRef<THREE.Mesh>(null);

  // Samples, waypoints and landmarks are deterministic per body.
  const samples = useMemo(() => {
    const r = (seed: number) => {
      let x = seed;
      return () => {
        x = (x * 9301 + 49297) % 233280;
        return x / 233280;
      };
    };
    const rng = r(cfg.terrainSeed * 13 + 7);
    const arr: { id: string; x: number; z: number; y: number; material: string }[] = [];
    for (let i = 0; i < budget.sampleCount; i++) {
      const x = (rng() - 0.5) * 150;
      const z = (rng() - 0.5) * 150;
      const y = hFn(x, z);
      arr.push({ id: `s${i}`, x, z, y, material: classifyMaterial(body, y) });
    }
    return arr;
  }, [cfg.terrainSeed, budget.sampleCount, body, hFn]);

  const [collectedIds, setCollectedIds] = useState<Set<string>>(() => new Set());
  const collectedRef = useRef(collectedIds);
  useEffect(() => {
    collectedRef.current = collectedIds;
  }, [collectedIds]);

  const waypoints = useMemo(() => {
    const r = (seed: number) => {
      let x = seed;
      return () => {
        x = (x * 9301 + 49297) % 233280;
        return x / 233280;
      };
    };
    const rng = r(cfg.terrainSeed * 31 + 5);
    return Array.from({ length: 5 }, (_, i) => {
      const x = (rng() - 0.5) * 120;
      const z = (rng() - 0.5) * 120;
      return { id: `w${i}`, x, z, y: hFn(x, z) };
    });
  }, [cfg.terrainSeed, hFn]);

  const landmarks = useMemo(() => makeLandmarks(cfg, 5), [cfg]);
  const [discovered, setDiscovered] = useState<Set<string>>(() => new Set());
  const discoveredRef = useRef(discovered);
  useEffect(() => {
    discoveredRef.current = discovered;
  }, [discovered]);

  // Instanced rocks.
  const rocks = useMemo(() => {
    const r = (seed: number) => {
      let x = seed;
      return () => {
        x = (x * 9301 + 49297) % 233280;
        return x / 233280;
      };
    };
    const rng = r(cfg.terrainSeed * 17 + 3);
    return Array.from({ length: budget.rockCount }, () => {
      const x = (rng() - 0.5) * 190;
      const z = (rng() - 0.5) * 190;
      return { x, z, s: 0.25 + rng() * 1.4, rot: rng() * Math.PI * 2, tilt: (rng() - 0.5) * 0.4 };
    });
  }, [cfg.terrainSeed, budget.rockCount]);

  const rockMesh = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    if (!rockMesh.current) return;
    const dummy = new THREE.Object3D();
    rocks.forEach((rk, i) => {
      dummy.position.set(rk.x, hFn(rk.x, rk.z) + rk.s * 0.25, rk.z);
      dummy.scale.setScalar(rk.s);
      dummy.rotation.set(rk.tilt, rk.rot, rk.tilt * 0.5);
      dummy.updateMatrix();
      rockMesh.current!.setMatrixAt(i, dummy.matrix);
    });
    rockMesh.current.instanceMatrix.needsUpdate = true;
  }, [rocks, hFn]);

  // Dust particle pool.
  const dustCount = budget.dust;
  const dustPositions = useMemo(() => new Float32Array(dustCount * 3).fill(9999), [dustCount]);
  const dustVel = useMemo(() => new Float32Array(dustCount * 3), [dustCount]);
  const dustLife = useMemo(() => new Float32Array(dustCount), [dustCount]);
  const dustCursor = useRef(0);
  const dustGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    return g;
  }, [dustPositions]);
  useEffect(() => () => dustGeo.dispose(), [dustGeo]);

  const spawnDust = (x: number, y: number, z: number, count: number, spread = 1.6, up = 1.4) => {
    for (let n = 0; n < count; n++) {
      const i = dustCursor.current;
      dustCursor.current = (dustCursor.current + 1) % dustCount;
      dustPositions[i * 3] = x + (Math.random() - 0.5) * 1.2;
      dustPositions[i * 3 + 1] = y + Math.random() * 0.4;
      dustPositions[i * 3 + 2] = z + (Math.random() - 0.5) * 1.2;
      dustVel[i * 3] = (Math.random() - 0.5) * spread;
      dustVel[i * 3 + 1] = Math.random() * up;
      dustVel[i * 3 + 2] = (Math.random() - 0.5) * spread;
      dustLife[i] = 0.8 + Math.random() * 0.9;
    }
  };

  // Sun direction.
  const sunDir = useMemo(() => {
    const a = cfg.sunAzimuth;
    const e = (cfg.sunElevation * Math.PI) / 2;
    return new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).normalize();
  }, [cfg]);

  // Input listeners.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) return;
      const k = e.key.toLowerCase();
      const inp = input.current;
      const down = e.type === 'keydown';
      switch (k) {
        case 'w':
        case 'arrowup':
          inp.forward = down;
          break;
        case 's':
        case 'arrowdown':
          inp.backward = down;
          break;
        case 'a':
        case 'arrowleft':
          inp.left = down;
          break;
        case 'd':
        case 'arrowright':
          inp.right = down;
          break;
        case ' ':
          inp.jump = down;
          e.preventDefault();
          break;
        case 'shift':
          inp.sprint = down;
          break;
        case 'e':
          if (down) inp.interact = true;
          break;
        case 'c':
          if (down) setCamMode((m) => (m === 'first' ? 'third' : 'first'));
          break;
        case 'f':
          if (down) {
            flashlightOn.current = !flashlightOn.current;
          }
          break;
        case 'l':
          if (down) {
            headlightsRef.current = !headlightsRef.current;
            setHeadlights(headlightsRef.current);
          }
          break;
        case 'r':
          if (down) inp.returnShip = true;
          break;
        case 'escape':
          if (down && document.pointerLockElement) document.exitPointerLock();
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);

    const onMove = (e: MouseEvent) => {
      if (!pointerLocked.current) return;
      mouse.current.x += e.movementX;
      mouse.current.y += e.movementY;
    };
    const onLock = () => {
      pointerLocked.current = document.pointerLockElement === gl.domElement;
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('pointerlockchange', onLock);
    const onClick = () => {
      if (!pointerLocked.current) gl.domElement.requestPointerLock?.();
    };
    gl.domElement.addEventListener('click', onClick);

    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('pointerlockchange', onLock);
      gl.domElement.removeEventListener('click', onClick);
    };
  }, [gl.domElement]);

  // Initial placements.
  useEffect(() => {
    const shipY = hFn(0, -6);
    shipPos.current.set(0, shipY, -6);
    player.current.pos.set(0, hFn(0, 0), 0);
    player.current.vel.set(0, 0, 0);
    rover.current.pos.set(2.6, hFn(2.6, 2.4) + 0.6, 2.4);
    rover.current.yaw = 0.4;
    if (shipGroup.current) shipGroup.current.position.set(0, shipY, -6);
  }, [hFn]);

  // Ambient wind only on bodies with an atmosphere.
  useEffect(() => {
    audio.setAmbientWind(cfg.hasAtmosphere, cfg.id === 'titan' ? 0.55 : 0.3);
    return () => audio.setAmbientWind(false);
  }, [cfg]);

  // Handle external landing changes (skip/abort).
  useEffect(() => {
    if (landing && !prevLanding.current) {
      landingRef.current = { active: true, t: 0, done: false };
      audio.landingThruster();
    } else if (!landing && prevLanding.current) {
      landingRef.current.active = false;
      const feet = hFn(player.current.pos.x, player.current.pos.z);
      player.current.pos.set(shipPos.current.x + 2, feet, shipPos.current.z);
      player.current.vel.set(0, 0, 0);
      if (shipGroup.current) shipGroup.current.position.copy(shipPos.current);
      audio.setRoverEngine(false);
    }
    prevLanding.current = landing;
  }, [landing, hFn]);

  useEffect(() => {
    audio.setRoverEngine(rover.current.inRover, 0);
  }, []);

  const stepTimer = useRef(0);
  const frames = useRef(0);
  const fpsTime = useRef(0);
  const fps = useRef(0);
  const hudTimer = useRef(0);

  const recover = () => {
    const p = player.current;
    let bestY = hFn(p.pos.x, p.pos.z);
    let bx = p.pos.x;
    let bz = p.pos.z;
    for (let i = 0; i < 8; i++) {
      const x = p.pos.x + (Math.random() - 0.5) * 6;
      const z = p.pos.z + (Math.random() - 0.5) * 6;
      const y = hFn(x, z);
      if (y > bestY) {
        bestY = y;
        bx = x;
        bz = z;
      }
    }
    p.pos.set(bx, bestY + 0.5, bz);
    p.vel.set(0, 0, 0);
  };

  const enterRover = () => {
    rover.current.inRover = true;
    onMission('rover');
  };
  const exitRover = () => {
    const r = rover.current;
    r.inRover = false;
    const fx = Math.sin(r.yaw);
    const fz = Math.cos(r.yaw);
    const rx = Math.cos(r.yaw);
    const rz = -Math.sin(r.yaw);
    const x = r.pos.x + rx * 2.2 - fx * 0.5;
    const z = r.pos.z + rz * 2.2 - fz * 0.5;
    player.current.pos.set(x, hFn(x, z), z);
    player.current.vel.set(0, 0, 0);
  };

  useFrame((_state, dt) => {
    if (paused) return;
    const dtc = Math.min(dt, 0.05);

    frames.current += 1;
    fpsTime.current += dt;
    if (fpsTime.current >= 0.5) {
      fps.current = frames.current / fpsTime.current;
      frames.current = 0;
      fpsTime.current = 0;
    }

    const inp = input.current;
    const p = player.current;
    const r = rover.current;

    // --- Landing sequence ---
    if (landingRef.current.active) {
      landingRef.current.t += dtc / (reduced ? 2.2 : 7);
      const t = Math.min(1, landingRef.current.t);
      const e = smooth(t);
      const shipBase = shipPos.current;
      if (shipGroup.current) shipGroup.current.position.set(shipBase.x, shipBase.y + 70 * (1 - e), shipBase.z);

      const orbit = 55 * (1 - e);
      const camX = shipBase.x + Math.sin(0.6) * orbit + 8 * (1 - e);
      const camZ = shipBase.z + Math.cos(0.6) * orbit + 12 * (1 - e);
      const camY = shipBase.y + 65 * (1 - e) + 4;
      camera.position.lerp(new THREE.Vector3(camX, camY, camZ), 0.12);
      camera.lookAt(shipBase.x, shipBase.y + 1 + 2 * (1 - e), shipBase.z);

      if (entryGlow.current) {
        entryGlow.current.visible = cfg.entryEffect !== 'none' && t < 0.62;
        const m = entryGlow.current.material as THREE.MeshBasicMaterial;
        m.opacity = Math.max(0, 0.55 * (1 - t / 0.62));
        entryGlow.current.scale.setScalar(1 + t * 1.6);
      }
      legRefs.current.forEach((leg, i) => {
        if (!leg) return;
        leg.rotation.z = (i % 2 === 0 ? -1 : 1) * (0.2 + e * 0.9);
      });
      if (Math.random() < 0.6 && cfg.hasAtmosphere) {
        spawnDust(shipBase.x, shipBase.y + 0.2, shipBase.z, 2, 0.6, 0.4);
      }

      if (t >= 1) {
        landingRef.current.active = false;
        landingRef.current.done = true;
        if (shipGroup.current) shipGroup.current.position.copy(shipBase);
        p.pos.set(shipBase.x + 2, hFn(shipBase.x + 2, shipBase.z), shipBase.z);
        p.vel.set(0, 0, 0);
        spawnDust(shipBase.x, shipBase.y, shipBase.z, 26, 2.4, 1.2);
        audio.touchdown();
        audio.setRoverEngine(false);
        onMission('land');
        onLandingDone();
      }
      onHud({
        body,
        bodyName: cfg.name,
        gravity: cfg.gravity,
        speed: 0,
        coords: [shipBase.x, shipBase.y, shipBase.z],
        heading: 0,
        distToShip: 0,
        roverDist: 0,
        inRover: false,
        samples: 0,
        totalSamples: budget.sampleCount,
        scanTarget: null,
        nearestSampleDist: null,
        fps: fps.current,
        camMode: 'third',
        flashlight: false,
        landing: true,
        landingT: t,
        playerPos: [shipBase.x, shipBase.y, shipBase.z],
        shipPos: [shipBase.x, shipBase.y, shipBase.z],
        roverPos: [r.pos.x, r.pos.y, r.pos.z],
        samplesPos: [],
        waypoints: [],
        discovered: [],
      });
      return;
    }

    // --- Rover ---
    if (r.inRover) {
      const throttle = inp.forward ? 1 : inp.backward ? 1 : 0;
      const reverse = inp.backward;
      const accel = reverse ? 9 : 7;
      if (throttle) r.speed += (reverse ? -1 : 1) * accel * dtc;
      if (!throttle) r.speed *= Math.pow(0.15, dtc);
      if (inp.jump) r.speed *= Math.pow(0.06, dtc); // handbrake

      const fx = Math.sin(r.yaw);
      const fz = Math.cos(r.yaw);
      const slopeAhead = hFn(r.pos.x + fx * 1.6, r.pos.z + fz * 1.6);
      const slopeBehind = hFn(r.pos.x - fx * 1.6, r.pos.z - fz * 1.6);
      const slope = (slopeAhead - slopeBehind) / 3.2;
      r.speed -= slope * cfg.gravity * dtc * 0.55;

      const steerInput = inp.left ? 1 : inp.right ? -1 : 0;
      const targetSteer = steerInput * 0.55;
      r.steer += (targetSteer - r.steer) * Math.min(1, dtc * 8);
      const speedFactor = Math.min(1, Math.abs(r.speed) / 3);
      r.yaw += r.steer * speedFactor * Math.sign(r.speed || 1) * 1.35 * dtc;

      r.speed = Math.max(-5, Math.min(12, r.speed));
      r.pos.x += fx * r.speed * dtc + Math.cos(r.yaw) * r.steer * 0.1 * dtc;
      r.pos.z += fz * r.speed * dtc - Math.sin(r.yaw) * r.steer * 0.1 * dtc;
      r.pos.x = Math.max(-HALF + 4, Math.min(HALF - 4, r.pos.x));
      r.pos.z = Math.max(-HALF + 4, Math.min(HALF - 4, r.pos.z));
      r.pos.y = hFn(r.pos.x, r.pos.z) + 0.6;
      r.spin += (r.speed * dtc) / 0.28;

      audio.setRoverEngine(true, Math.min(1, Math.abs(r.speed) / 10));
      if (Math.abs(r.speed) > 2 && cfg.dustAmount > 0) {
        if (Math.random() < cfg.dustAmount * 0.7) {
          const bx = r.pos.x - fx * 1.5;
          const bz = r.pos.z - fz * 1.5;
          spawnDust(bx, r.pos.y - 0.2, bz, 2, 1.2, 0.8);
        }
      }

      if (inp.interact) {
        inp.interact = false;
        if (Math.abs(r.speed) < 0.6) exitRover();
      }
    } else {
      // --- Astronaut ---
      p.yaw -= mouse.current.x * 0.0026;
      p.pitch -= mouse.current.y * 0.0026;
      p.pitch = Math.max(-1.25, Math.min(1.25, p.pitch));
      mouse.current.x = 0;
      mouse.current.y = 0;

      const fx = Math.sin(p.yaw);
      const fz = Math.cos(p.yaw);
      const rx = Math.cos(p.yaw);
      const rz = -Math.sin(p.yaw);
      const mx = (inp.forward ? fx : 0) + (inp.backward ? -fx : 0) + (inp.right ? rx : 0) + (inp.left ? -rx : 0);
      const mz = (inp.forward ? fz : 0) + (inp.backward ? -fz : 0) + (inp.right ? rz : 0) + (inp.left ? -rz : 0);
      const len = Math.hypot(mx, mz) || 1;
      const base = inp.sprint ? 6.4 : 3.2;
      const targetX = (mx / len) * base;
      const targetZ = (mz / len) * base;
      const accel = p.onGround ? 1 - Math.exp(-12 * dtc) : 1 - Math.exp(-2.5 * dtc);
      p.vel.x += (targetX - p.vel.x) * accel;
      p.vel.z += (targetZ - p.vel.z) * accel;

      if (inp.jump && p.onGround) {
        p.vel.y = Math.sqrt(2 * cfg.gravity * 1.5);
        p.onGround = false;
        inp.jump = false;
      }
      p.vel.y -= cfg.gravity * dtc;
      p.pos.x += p.vel.x * dtc;
      p.pos.z += p.vel.z * dtc;
      p.pos.y += p.vel.y * dtc;

      const ground = hFn(p.pos.x, p.pos.z);
      if (p.pos.y < ground) {
        p.pos.y = ground;
        if (p.vel.y < 0) p.vel.y = 0;
        p.onGround = true;
      } else if (p.pos.y > ground + 0.08) {
        p.onGround = false;
      }

      if (p.pos.y < ground - 3 || !Number.isFinite(p.pos.y)) recover();
      p.pos.x = Math.max(-HALF + 3, Math.min(HALF - 3, p.pos.x));
      p.pos.z = Math.max(-HALF + 3, Math.min(HALF - 3, p.pos.z));

      // Animation phase and footsteps.
      const horizSpeed = Math.hypot(p.vel.x, p.vel.z);
      if (p.onGround && horizSpeed > 0.35) {
        p.walk += dtc * (4 + horizSpeed * 1.4);
        stepTimer.current += dtc;
        const interval = inp.sprint ? 0.28 : 0.5;
        if (stepTimer.current > interval) {
          stepTimer.current = 0;
          audio.footstep(cfg.id === 'europa' ? 'ice' : cfg.id === 'mercury' ? 'rock' : cfg.id === 'titan' ? 'haze' : 'dust');
        }
      } else {
        p.walk *= 0.9;
      }

      if (inp.interact) {
        inp.interact = false;
        // A rover call sign is a safe action: board first when it is close.
        if (Math.hypot(r.pos.x - p.pos.x, r.pos.z - p.pos.z) < 4) {
          enterRover();
        } else {
        // Collect the nearest sample.
        let nearest = -1;
        let nd = 2.8;
        samples.forEach((sp, i) => {
          if (collectedRef.current.has(sp.id)) return;
          const d = Math.hypot(sp.x - p.pos.x, sp.z - p.pos.z);
          if (d < nd) {
            nd = d;
            nearest = i;
          }
        });
        if (nearest >= 0) {
          const sp = samples[nearest];
          setCollectedIds((prev) => {
            if (prev.has(sp.id)) return prev;
            const next = new Set(prev).add(sp.id);
            return next;
          });
          onCollect({ id: sp.id, name: sampleName(body, nearest), material: sp.material });
          audio.scanner();
          onMission('sample1');
          if (collectedRef.current.size + 1 >= 2) onMission('sample2');
        }
        }
      }

      if (inp.returnShip && Math.hypot(shipPos.current.x - p.pos.x, shipPos.current.z - p.pos.z) < 4.5) {
        onMission('return');
      }

      // Landmark discovery.
      for (const l of landmarks) {
        const d = Math.hypot(l.x - p.pos.x, l.z - p.pos.z);
        if (d < l.radius + 2 && !discoveredRef.current.has(l.id)) {
          setDiscovered((prev) => new Set(prev).add(l.id));
          discoveredRef.current.add(l.id);
          onDiscover(l);
          const map: Record<string, string> = { crater: 'crater', ridge: 'ridge', valley: 'waypoint', basin: 'waypoint', dune: 'dune', ice: 'ice' };
          onMission(map[l.kind] ?? 'waypoint');
        }
      }
      for (const w of waypoints) {
        if (Math.hypot(w.x - p.pos.x, w.z - p.pos.z) < 3) onMission('waypoint');
      }
    }

    // --- Camera ---
    const inRover = r.inRover;
    const targetYaw = inRover ? r.yaw : p.yaw;
    const targetPitch = inRover ? -0.05 : p.pitch;
    const basePos = inRover ? r.pos : p.pos;
    const eyeY = inRover ? 1.15 : 1.65;

    if (camModeRef.current === 'first') {
      const bob = !inRover && p.onGround ? Math.sin(p.walk * 2) * 0.035 : 0;
      camera.position.set(basePos.x, basePos.y + eyeY + bob, basePos.z);
      camera.quaternion.setFromEuler(new THREE.Euler(targetPitch, targetYaw, 0, 'YXZ'));
    } else {
      const dist = inRover ? 9.5 : 5.6;
      const height = inRover ? 4.6 : 2.6;
      const cx = basePos.x - Math.sin(targetYaw) * dist;
      const cz = basePos.z - Math.cos(targetYaw) * dist;
      const cy = basePos.y + height;
      camera.position.lerp(new THREE.Vector3(cx, cy, cz), 1 - Math.exp(-8 * dtc));
      camera.lookAt(basePos.x, basePos.y + (inRover ? 1.2 : 1.1), basePos.z);
    }

    // --- Group transforms ---
    if (astroGroup.current) {
      astroGroup.current.position.copy(p.pos);
      astroGroup.current.rotation.y = p.yaw;
      astroGroup.current.visible = !inRover && !landingRef.current.active;
      const slopeNormal = terrainNormal(cfg, noiseFn, craters, p.pos.x, p.pos.z, 0.7);
      astroGroup.current.rotation.x = (slopeNormal[2] ?? 0) * 0.25;
      astroGroup.current.rotation.z = -(slopeNormal[0] ?? 0) * 0.25;
    }
    if (astroGroup.current) {
      const moving = Math.hypot(p.vel.x, p.vel.z);
      const amp = Math.min(0.95, moving / 5);
      const swing = Math.sin(p.walk * 2.1) * amp;
      if (leftLeg.current) leftLeg.current.rotation.x = swing;
      if (rightLeg.current) rightLeg.current.rotation.x = -swing;
      if (leftArm.current) leftArm.current.rotation.x = -swing * 0.8;
      if (rightArm.current) rightArm.current.rotation.x = swing * 0.8;
      if (!p.onGround) {
        if (leftLeg.current) leftLeg.current.rotation.x = 0.35;
        if (rightLeg.current) rightLeg.current.rotation.x = -0.2;
      }
    }

    if (roverGroup.current) {
      roverGroup.current.position.copy(r.pos);
      roverGroup.current.rotation.y = r.yaw;
      roverGroup.current.visible = true;
      wheelRefs.current.forEach((wheel, i) => {
        if (!wheel) return;
        wheel.rotation.x = r.spin;
        if (i < 2) wheel.rotation.y = r.steer;
      });
      if (roverTilt.current) {
        const fx = Math.sin(r.yaw);
        const fz = Math.cos(r.yaw);
        const rx = Math.cos(r.yaw);
        const rz = -Math.sin(r.yaw);
        const front = (hFn(r.pos.x + fx * 1.1, r.pos.z + fz * 1.1) + hFn(r.pos.x + fx * 1.1 + rx * 0.7, r.pos.z + fz * 1.1 + rz * 0.7)) / 2;
        const rear = (hFn(r.pos.x - fx * 1.1, r.pos.z - fz * 1.1) + hFn(r.pos.x - fx * 1.1 + rx * 0.7, r.pos.z - fz * 1.1 + rz * 0.7)) / 2;
        const left = hFn(r.pos.x + rx * 0.8, r.pos.z + rz * 0.8);
        const right = hFn(r.pos.x - rx * 0.8, r.pos.z - rz * 0.8);
        const pitch = Math.atan2(front - rear, 2.2);
        const roll = Math.atan2(left - right, 1.6);
        roverTilt.current.rotation.x = -pitch;
        roverTilt.current.rotation.z = roll;
        roverTilt.current.position.y = (front + rear) / 2 - r.pos.y + 0.6;
      }
    }

    // --- One utility spotlight serves both the suit lamp and the rover
    // headlights. Keeping one light mounted avoids a shader recompile when a
    // lamp is switched on.
    if (utilityLight.current && utilityTarget.current) {
      if (inRover) {
        const fx = Math.sin(r.yaw);
        const fz = Math.cos(r.yaw);
        utilityLight.current.intensity = headlightsRef.current ? 14 : 0;
        utilityLight.current.position.set(r.pos.x + fx * 1.2, r.pos.y + 0.8, r.pos.z + fz * 1.2);
        utilityTarget.current.position.set(r.pos.x + fx * 14, r.pos.y - 0.5, r.pos.z + fz * 14);
      } else {
        utilityLight.current.intensity = flashlightOn.current ? 10 : 0;
        utilityLight.current.position.copy(camera.position);
        const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        utilityTarget.current.position.copy(camera.position).addScaledVector(dir, 14);
      }
      utilityLight.current.target = utilityTarget.current;
    }

    // --- Dust update ---
    let dustActive = false;
    for (let i = 0; i < dustCount; i++) {
      if (dustLife[i] <= 0) continue;
      dustActive = true;
      dustLife[i] -= dtc;
      dustPositions[i * 3] += dustVel[i * 3] * dtc;
      dustPositions[i * 3 + 1] += dustVel[i * 3 + 1] * dtc;
      dustPositions[i * 3 + 2] += dustVel[i * 3 + 2] * dtc;
      dustVel[i * 3 + 1] -= 2.2 * dtc;
      if (dustLife[i] <= 0) {
        dustPositions[i * 3] = 9999;
        dustPositions[i * 3 + 1] = 9999;
        dustPositions[i * 3 + 2] = 9999;
      }
    }
    if (dustActive) (dustGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    // Reset edge-triggered flags.
    inp.interact = false;
    inp.returnShip = false;

    // --- HUD (throttled to 10 Hz) ---
    hudTimer.current += dtc;
    if (hudTimer.current < 0.1) return;
    hudTimer.current = 0;

    const heading = ((targetYaw * 180) / Math.PI + 360) % 360;
    let nearestD = Infinity;
    samples.forEach((sp) => {
      if (collectedRef.current.has(sp.id)) return;
      const d = Math.hypot(sp.x - p.pos.x, sp.z - p.pos.z);
      if (d < nearestD) nearestD = d;
    });
    let nearestLandmark: string | null = null;
    for (const l of landmarks) {
      if (Math.hypot(l.x - p.pos.x, l.z - p.pos.z) < 10) nearestLandmark = l.name;
    }
    const slope = Math.abs(1 - (terrainNormal(cfg, noiseFn, craters, p.pos.x, p.pos.z)[1] ?? 1));

    onHud({
      body,
      bodyName: cfg.name,
      gravity: cfg.gravity,
      speed: inRover ? Math.abs(r.speed) : Math.hypot(p.vel.x, p.vel.z),
      coords: [p.pos.x, p.pos.y, p.pos.z],
      heading,
      distToShip: Math.hypot(shipPos.current.x - p.pos.x, shipPos.current.z - p.pos.z),
      roverDist: Math.hypot(r.pos.x - p.pos.x, r.pos.z - p.pos.z),
      inRover,
      samples: collectedRef.current.size,
      totalSamples: budget.sampleCount,
      scanTarget: nearestD < 30 ? sampleName(body, samples.findIndex((s) => !collectedRef.current.has(s.id))) : null,
      nearestSampleDist: Number.isFinite(nearestD) ? nearestD : null,
      fps: fps.current,
      camMode: camModeRef.current,
      flashlight: flashlightOn.current,
      headlights: headlightsRef.current,
      landing: false,
      slope,
      nearestLandmark,
      playerPos: [p.pos.x, p.pos.y, p.pos.z],
      shipPos: [shipPos.current.x, shipPos.current.y, shipPos.current.z],
      roverPos: [r.pos.x, r.pos.y, r.pos.z],
      samplesPos: samples.map((s) => ({ id: s.id, x: s.x, z: s.z, collected: collectedRef.current.has(s.id) })),
      waypoints: waypoints.map((w) => ({ id: w.id, x: w.x, z: w.z })),
      discovered: landmarks.filter((l) => discoveredRef.current.has(l.id)).map((l) => l.id),
    });
  });

  const groundColor = cfg.groundColor;

  return (
    <>
      <color attach="background" args={[cfg.skyColor]} />
      <fog attach="fog" args={[cfg.fogColor, cfg.fogNear, cfg.fogFar]} />

      <ambientLight intensity={Math.max(0.12, cfg.ambient * 1.3)} />
      <directionalLight
        position={[sunDir.x * 70, sunDir.y * 70, sunDir.z * 70]}
        intensity={cfg.sunIntensity}
        color={cfg.sunColor}
        castShadow={budget.shadow}
        shadow-mapSize-width={budget.shadow ? 2048 : 1024}
        shadow-mapSize-height={budget.shadow ? 2048 : 1024}
        shadow-camera-far={220}
        shadow-camera-left={-70}
        shadow-camera-right={70}
        shadow-camera-top={70}
        shadow-camera-bottom={-70}
        shadow-bias={-0.0008}
      />

      {/* Terrain chunks */}
      <ChunkedTerrain cfg={cfg} noise={noiseFn} craters={craters} res={budget.chunkRes} material={surface.material} />

      {/* Far ground plane and distant ridges hide the chunk edge. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -18, 0]} receiveShadow>
        <circleGeometry args={[340, 48]} />
        <meshStandardMaterial color={groundColor} roughness={1} metalness={0} />
      </mesh>
      <DistantRidges cfg={cfg} noise={noiseFn} craters={craters} />

      {/* Instanced rocks */}
      <instancedMesh ref={rockMesh} args={[undefined, undefined, budget.rockCount]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color={cfg.rockColor} roughness={0.92} metalness={cfg.id === 'europa' ? 0.1 : 0.02} />
      </instancedMesh>

      <LandmarkBeacons landmarks={landmarks} discovered={discovered} />

      {/* Samples */}
      {samples.map((s) => {
        const got = collectedIds.has(s.id);
        return (
          <group key={s.id} position={[s.x, s.y + 0.45, s.z]}>
            <mesh castShadow>
              <octahedronGeometry args={[0.32, 0]} />
              <meshStandardMaterial color={got ? '#555' : '#ffcc44'} emissive={got ? '#000' : '#aa8822'} emissiveIntensity={0.6} roughness={0.4} />
            </mesh>
            {!got && (
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.55, 0.62, 18]} />
                <meshBasicMaterial color="#ffcc44" transparent opacity={0.5} side={THREE.DoubleSide} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Waypoints */}
      {waypoints.map((w) => (
        <group key={w.id} position={[w.x, w.y + 0.1, w.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.2, 1.35, 24]} />
            <meshBasicMaterial color="#00ffaa" transparent opacity={0.6} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 2, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 4, 8]} />
            <meshBasicMaterial color="#00ffaa" transparent opacity={0.55} />
          </mesh>
        </group>
      ))}

      {/* Lander with deployable legs */}
      <group ref={shipGroup} position={shipPos.current}>
        <mesh position={[0, 1.5, 0]} castShadow>
          <boxGeometry args={[2.3, 1.4, 2.3]} />
          <meshStandardMaterial color="#b8c0cc" metalness={0.55} roughness={0.35} />
        </mesh>
        <mesh position={[0, 2.5, 0]} castShadow>
          <cylinderGeometry args={[0.9, 1.1, 0.9, 8]} />
          <meshStandardMaterial color="#8a94a4" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 2.5, 0.9]}>
          <boxGeometry args={[0.7, 0.4, 0.08]} />
          <meshStandardMaterial color="#7fd0ff" emissive="#2a6a9a" emissiveIntensity={0.7} />
        </mesh>
        <mesh position={[0, 0.55, 0]}>
          <cylinderGeometry args={[1.25, 1.45, 0.5, 12]} />
          <meshStandardMaterial color="#555c66" metalness={0.7} roughness={0.3} />
        </mesh>
        {[0, 1, 2, 3].map((i) => {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
          return (
            <group key={i} ref={(el) => { legRefs.current[i] = el; }} position={[Math.cos(a) * 1.1, 0.5, Math.sin(a) * 1.1]}>
              <mesh position={[Math.cos(a) * 0.35, -0.6, Math.sin(a) * 0.35]} castShadow>
                <cylinderGeometry args={[0.07, 0.07, 1.4, 6]} />
                <meshStandardMaterial color="#777f8c" metalness={0.7} roughness={0.3} />
              </mesh>
            </group>
          );
        })}
        <mesh ref={entryGlow} visible={false} position={[0, 1.4, 0]}>
          <sphereGeometry args={[2.2, 16, 16]} />
          <meshBasicMaterial color={cfg.entryEffect === 'plasma' ? '#ff8a3a' : '#d9a07a'} transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>

      {/* Rover */}
      <group ref={roverGroup}>
        <group ref={roverTilt}>
          <mesh position={[0, 0.55, 0]} castShadow>
            <boxGeometry args={[1.7, 0.4, 2.5]} />
            <meshStandardMaterial color="#c9a06a" metalness={0.45} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.9, -0.25]} castShadow>
            <boxGeometry args={[1.2, 0.5, 1.1]} />
            <meshStandardMaterial color="#a88a5a" metalness={0.3} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.95, 0.75]}>
            <boxGeometry args={[0.5, 0.35, 0.25]} />
            <meshStandardMaterial color="#4a90d9" emissive="#1a4a7a" emissiveIntensity={0.4} />
          </mesh>
          <mesh position={[0, 0.75, -1.35]} castShadow>
            <boxGeometry args={[1.1, 0.08, 0.6]} />
            <meshStandardMaterial color="#2a3a5a" metalness={0.2} roughness={0.4} />
          </mesh>
          {[
            [-0.95, 0, 1.0],
            [0.95, 0, 1.0],
            [-0.95, 0, 0],
            [0.95, 0, 0],
            [-0.95, 0, -1.0],
            [0.95, 0, -1.0],
          ].map((w, i) => (
            <group key={i} ref={(el) => { wheelRefs.current[i] = el; }} position={[w[0], 0.28, w[2]]}>
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.3, 0.3, 0.26, 14]} />
                <meshStandardMaterial color="#24262a" roughness={0.8} />
              </mesh>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.12, 0.12, 0.28, 10]} />
                <meshStandardMaterial color="#9aa4b2" metalness={0.7} roughness={0.3} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.62, 1.3]}>
            <boxGeometry args={[0.7, 0.18, 0.08]} />
            <meshStandardMaterial color={headlights ? '#fff6cc' : '#666'} emissive={headlights ? '#fff2b0' : '#000'} emissiveIntensity={headlights ? 1.4 : 0} />
          </mesh>
        </group>
      </group>

      {/* Astronaut */}
      <group ref={astroGroup}>
        <mesh position={[0, 1.0, 0]} castShadow>
          <capsuleGeometry args={[0.33, 0.75, 6, 12]} />
          <meshStandardMaterial color="#e6e9ee" roughness={0.55} metalness={0.05} />
        </mesh>
        <mesh position={[0, 1.18, -0.22]} castShadow>
          <boxGeometry args={[0.52, 0.62, 0.24]} />
          <meshStandardMaterial color="#9aa4b2" roughness={0.5} metalness={0.2} />
        </mesh>
        <mesh position={[0, 1.78, 0]} castShadow>
          <sphereGeometry args={[0.3, 18, 18]} />
          <meshStandardMaterial color="#f4f6f8" roughness={0.35} metalness={0.1} />
        </mesh>
        <mesh position={[0, 1.8, 0.19]} rotation={[0.1, 0, 0]}>
          <sphereGeometry args={[0.235, 18, 18]} />
          <meshStandardMaterial color="#6f8fa8" metalness={0.9} roughness={0.08} emissive="#0a1a2a" emissiveIntensity={0.3} />
        </mesh>
        <mesh position={[0, 1.98, -0.12]} rotation={[0.4, 0, 0]}>
          <boxGeometry args={[0.1, 0.08, 0.2]} />
          <meshStandardMaterial color="#ffd27a" emissive="#ffb020" emissiveIntensity={0.9} />
        </mesh>
        {/* Arms */}
        <group ref={leftArm} position={[-0.38, 1.32, 0]}>
          <mesh position={[0, -0.28, 0]} castShadow>
            <capsuleGeometry args={[0.09, 0.42, 4, 8]} />
            <meshStandardMaterial color="#d9dde3" roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.55, 0]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial color="#c8ccd2" roughness={0.6} />
          </mesh>
        </group>
        <group ref={rightArm} position={[0.38, 1.32, 0]}>
          <mesh position={[0, -0.28, 0]} castShadow>
            <capsuleGeometry args={[0.09, 0.42, 4, 8]} />
            <meshStandardMaterial color="#d9dde3" roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.55, 0]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial color="#c8ccd2" roughness={0.6} />
          </mesh>
        </group>
        {/* Legs */}
        <group ref={leftLeg} position={[-0.16, 0.55, 0]}>
          <mesh position={[0, -0.28, 0]} castShadow>
            <capsuleGeometry args={[0.1, 0.4, 4, 8]} />
            <meshStandardMaterial color="#d9dde3" roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.52, 0.06]}>
            <boxGeometry args={[0.16, 0.12, 0.28]} />
            <meshStandardMaterial color="#6a6f78" roughness={0.8} />
          </mesh>
        </group>
        <group ref={rightLeg} position={[0.16, 0.55, 0]}>
          <mesh position={[0, -0.28, 0]} castShadow>
            <capsuleGeometry args={[0.1, 0.4, 4, 8]} />
            <meshStandardMaterial color="#d9dde3" roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.52, 0.06]}>
            <boxGeometry args={[0.16, 0.12, 0.28]} />
            <meshStandardMaterial color="#6a6f78" roughness={0.8} />
          </mesh>
        </group>
      </group>

      {/* Sky objects */}
      {cfg.skyObjects === 'earth' && (
        <mesh position={[sunDir.x * 90 + 30, 58, sunDir.z * 90 - 60]}>
          <sphereGeometry args={[7, 24, 24]} />
          <meshBasicMaterial color="#6fb6ff" />
        </mesh>
      )}
      {cfg.skyObjects === 'jupiter' && (
        <mesh position={[20, 44, -105]}>
          <sphereGeometry args={[14, 28, 28]} />
          <meshStandardMaterial color="#d8b48b" roughness={0.9} emissive="#3a2a1a" emissiveIntensity={0.4} />
        </mesh>
      )}
      {cfg.skyObjects === 'sun' && (
        <mesh position={[sunDir.x * 110, sunDir.y * 110, sunDir.z * 110]}>
          <sphereGeometry args={[4.5, 24, 24]} />
          <meshBasicMaterial color="#fff5e0" />
        </mesh>
      )}

      <Starfield count={budget.stars} radius={140} size={0.8} tintMode="neutral" />

      {/* Particles */}
      <points geometry={dustGeo}>
        <pointsMaterial color={cfg.dustColor} size={0.32} transparent opacity={0.5} depthWrite={false} sizeAttenuation />
      </points>

      <spotLight ref={utilityLight} angle={0.5} penumbra={0.55} intensity={0} distance={40} color="#fff4d8" />
      <object3D ref={utilityTarget} />
    </>
  );
}
