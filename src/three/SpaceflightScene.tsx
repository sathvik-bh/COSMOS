import { useEffect, useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SHIPS, stepShip, emptyInput, type ShipClass, type FlightMode, type InputState } from '../simulator/physics';
import { DESTINATIONS, destinationById } from '../simulator/destinations';
import { planets } from '../data/planets';
import { Starfield } from './Starfield';
import type { Quality } from '../lib/quality';

type Props = {
  quality: Quality;
  reduced: boolean;
  shipClass: ShipClass;
  flightMode: FlightMode;
  cameraMode: 'chase' | 'firstperson' | 'cinematic' | 'freelook';
  setCameraMode: (m: any) => void;
  paused: boolean;
  setPaused: (v: boolean) => void;
  selectedDest: string | null;
  setSelectedDest: (id: string | null) => void;
  autopilot: boolean;
  setAutopilot: (v: boolean) => void;
  showMap: boolean;
  setShowMap: (v: boolean) => void;
  sensitivity: number;
  confirmHome: boolean;
  setConfirmHome: (v: boolean) => void;
  homeNonce: number;
  setHomeNonce: (n: number) => void;
  onHud: (h: any) => void;
  onMission: (id: string) => void;
  onExit: () => void;
};

// Convert display orbit to scene positions (same as destinations).
function planetPos(p: any) {
  const ang = p.phase;
  const r = p.displayOrbit;
  return new THREE.Vector3(Math.cos(ang) * r, 0, Math.sin(ang) * r);
}

export function SpaceflightScene(props: Props) {
  const {
    quality, shipClass, flightMode, cameraMode, setCameraMode,
    paused, setPaused, selectedDest, autopilot, setAutopilot,
    showMap, setShowMap, sensitivity, homeNonce,
    onHud, onMission,
  } = props;

  const { gl, camera } = useThree();
  const spec = SHIPS[shipClass];

  // Ship state refs
  const shipPos = useRef(new THREE.Vector3(0, 0, 8));
  const shipVel = useRef(new THREE.Vector3(0, 0, 0));
  const shipQuat = useRef(new THREE.Quaternion());
  const shipAng = useRef(new THREE.Vector3(0, 0, 0));
  const input = useRef<InputState>(emptyInput());
  const mouseDelta = useRef({ x: 0, y: 0 });
  const pointerLocked = useRef(false);

  // Camera state
  const freeLookAngles = useRef({ theta: 0, phi: 0.3 });
  const cinematicAngle = useRef(0);

  // Warp state
  const warpStage = useRef<'idle' | 'charging' | 'traveling' | 'arriving'>('idle');
  const warpTimer = useRef(0);
  const warpTarget = useRef<THREE.Vector3 | null>(null);
  const warpOrigin = useRef<THREE.Vector3 | null>(null);

  // Autopilot stage
  const apStage = useRef('idle');

  // Docking
  const docked = useRef(false);

  // FPS
  const frames = useRef(0);
  const fpsAcc = useRef(0);
  const fpsTime = useRef(0);

  // Mission flags
  const missionFlags = useRef<Record<string, boolean>>({});

  // Home reset on homeNonce change
  const lastHome = useRef(homeNonce);
  useEffect(() => {
    if (homeNonce !== lastHome.current) {
      lastHome.current = homeNonce;
      shipPos.current.set(0, 0, 8);
      shipVel.current.set(0, 0, 0);
      shipQuat.current.identity();
      shipAng.current.set(0, 0, 0);
    }
  }, [homeNonce]);

  // Input listeners
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (paused) {
        if (e.key === 'Escape') {
          setPaused(false);
        }
        return;
      }
      const el = e.target as HTMLElement | null;
      if (el && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) return;
      const k = e.key.toLowerCase();
      const inp = input.current;
      switch (k) {
        case 'w': inp.forward = e.type === 'keydown'; break;
        case 's': inp.backward = e.type === 'keydown'; break;
        case 'a': inp.left = e.type === 'keydown'; break;
        case 'd': inp.right = e.type === 'keydown'; break;
        case ' ': inp.up = e.type === 'keydown'; e.preventDefault(); break;
        case 'control': inp.down = e.type === 'keydown'; break;
        case 'shift': inp.boost = e.type === 'keydown'; break;
        case 'x': inp.brake = e.type === 'keydown'; break;
        case 'q': inp.rollLeft = e.type === 'keydown'; break;
        case 'e': inp.rollRight = e.type === 'keydown'; break;
        case 'c':
          if (e.type === 'keydown') {
            const order = ['chase', 'firstperson', 'cinematic', 'freelook'];
            const i = order.indexOf(cameraMode);
            setCameraMode(order[(i + 1) % order.length]);
          }
          break;
        case 'm':
          if (e.type === 'keydown') setShowMap(!showMap);
          break;
        case 'h':
          if (e.type === 'keydown') props.setConfirmHome(true);
          break;
        case 'escape':
          if (e.type === 'keydown') {
            if (document.pointerLockElement) document.exitPointerLock();
            setPaused(true);
          }
          break;
      }
    };
    const kd = (e: KeyboardEvent) => onKey(e);
    const ku = (e: KeyboardEvent) => onKey(e);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);

    const onMove = (e: MouseEvent) => {
      if (!pointerLocked.current) return;
      mouseDelta.current.x += e.movementX;
      mouseDelta.current.y += e.movementY;
    };
    const onLockChange = () => {
      pointerLocked.current = document.pointerLockElement === gl.domElement;
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('pointerlockchange', onLockChange);

    const onClick = () => {
      if (!pointerLocked.current && !paused) {
        gl.domElement.requestPointerLock?.();
      }
    };
    gl.domElement.addEventListener('click', onClick);

    return () => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('pointerlockchange', onLockChange);
      gl.domElement.removeEventListener('click', onClick);
    };
  }, [paused, cameraMode, showMap, gl.domElement, setCameraMode, setShowMap, setPaused, props]);

  // Pause home confirm handling: parent passes confirmHome; we reset when true then set false
  useEffect(() => {
    if (props.confirmHome) {
      // reset position
      shipPos.current.set(0, 0, 8);
      shipVel.current.set(0, 0, 0);
      shipQuat.current.identity();
      shipAng.current.set(0, 0, 0);
      props.setConfirmHome(false);
    }
  }, [props.confirmHome, props]);

  // refs for ship group
  const shipGroup = useRef<THREE.Group>(null);
  const exhaustRef = useRef<THREE.Points>(null);

  // Asteroid instanced mesh
  const asteroidCount = quality === 'low' ? 400 : quality === 'medium' ? 800 : 1400;
  const asteroidMesh = useRef<THREE.InstancedMesh>(null);
  const asteroidData = useMemo(() => {
    const arr: { pos: THREE.Vector3; scale: number; rot: number }[] = [];
    const rng = (s: number) => {
      let x = s;
      return () => { x = (x * 9301 + 49297) % 233280; return x / 233280; };
    };
    const r = rng(42);
    for (let i = 0; i < asteroidCount; i++) {
      const angle = r() * Math.PI * 2;
      const rad = 10 + r() * 6; // asteroid belt between mars/jupiter-ish
      const y = (r() - 0.5) * 1.2;
      arr.push({
        pos: new THREE.Vector3(Math.cos(angle) * rad, y, Math.sin(angle) * rad),
        scale: 0.05 + r() * 0.12,
        rot: r() * Math.PI * 2,
      });
    }
    return arr;
  }, [asteroidCount]);

  useEffect(() => {
    if (!asteroidMesh.current) return;
    const dummy = new THREE.Object3D();
    asteroidData.forEach((a, i) => {
      dummy.position.copy(a.pos);
      dummy.scale.setScalar(a.scale);
      dummy.rotation.set(a.rot, a.rot * 0.5, 0);
      dummy.updateMatrix();
      asteroidMesh.current!.setMatrixAt(i, dummy.matrix);
    });
    asteroidMesh.current.instanceMatrix.needsUpdate = true;
  }, [asteroidData]);

  // Space station group ref
  const stationGroup = useRef<THREE.Group>(null);

  // nearest destination
  function nearestDest(pos: THREE.Vector3) {
    let best: any = null;
    let bestD = Infinity;
    for (const d of DESTINATIONS) {
      const dd = pos.distanceTo(d.position);
      if (dd < bestD) { bestD = dd; best = d; }
    }
    return { dest: best, dist: bestD };
  }

  // Mission check helper
  function checkMissions(pos: THREE.Vector3) {
    const earth = destinationById('earth')!;
    if (!missionFlags.current['earth-orbit'] && pos.distanceTo(earth.position) < 6 && pos.distanceTo(earth.position) > 2) {
      missionFlags.current['earth-orbit'] = true; onMission('earth-orbit');
    }
    const moon = destinationById('moon')!;
    if (!missionFlags.current['moon'] && pos.distanceTo(moon.position) < 2) {
      missionFlags.current['moon'] = true; onMission('moon');
    }
    const mars = destinationById('mars')!;
    if (!missionFlags.current['mars'] && pos.distanceTo(mars.position) < 2.5) {
      missionFlags.current['mars'] = true; onMission('mars');
    }
    const jupiter = destinationById('jupiter')!;
    if (!missionFlags.current['jupiter'] && pos.distanceTo(jupiter.position) < 4) {
      missionFlags.current['jupiter'] = true; onMission('jupiter');
    }
    const saturn = destinationById('saturn')!;
    if (!missionFlags.current['saturn-rings'] && pos.distanceTo(saturn.position) < 3) {
      missionFlags.current['saturn-rings'] = true; onMission('saturn-rings');
    }
    const pluto = destinationById('pluto')!;
    if (!missionFlags.current['pluto'] && pos.distanceTo(pluto.position) < 2) {
      missionFlags.current['pluto'] = true; onMission('pluto');
    }
    // asteroid belt
    if (!missionFlags.current['asteroid']) {
      const belt = pos.distanceTo(new THREE.Vector3(0, 0, 0));
      // check if in belt radius ~10-16
      if (belt > 10 && belt < 16) {
        missionFlags.current['asteroid'] = true; onMission('asteroid');
      }
    }
  }

  useFrame((_state, dt) => {
    if (paused) return;

    // FPS
    frames.current++;
    fpsTime.current += dt;
    if (fpsTime.current >= 0.5) {
      fpsAcc.current = frames.current / fpsTime.current;
      frames.current = 0;
      fpsTime.current = 0;
    }

    const inp = input.current;

    // Autopilot logic
    if (autopilot && selectedDest) {
      const dest = destinationById(selectedDest);
      if (dest) {
        const toDest = dest.position.clone().sub(shipPos.current);
        const dist = toDest.length();
        // align
        const desiredQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), toDest.clone().normalize());
        shipQuat.current.slerp(desiredQuat, Math.min(1, dt * 2.5));
        // thrust
        if (dist > dest.radius + 3) {
          inp.forward = true;
          inp.boost = dist > 15;
        } else {
          inp.forward = false;
          inp.brake = true;
        }
        if (dist < dest.radius + 3) {
          setAutopilot(false);
          inp.forward = false;
          inp.brake = true;
          apStage.current = 'arrived';
        } else {
          apStage.current = dist > 20 ? 'cruising' : 'approaching';
        }
        // hyperspace for distant
        if (dist > 22 && warpStage.current === 'idle') {
          // trigger warp
          warpStage.current = 'charging';
          warpTimer.current = 0;
          warpOrigin.current = shipPos.current.clone();
          warpTarget.current = dest.position.clone().add(new THREE.Vector3(0, 0, 5));
        }
      }
    } else {
      apStage.current = 'idle';
    }

    // Hyperspace state machine
    if (warpStage.current !== 'idle') {
      warpTimer.current += dt;
      if (warpStage.current === 'charging') {
        if (warpTimer.current > 1.2) {
          warpStage.current = 'traveling';
          warpTimer.current = 0;
        }
      } else if (warpStage.current === 'traveling') {
        // teleport progress
        if (warpOrigin.current && warpTarget.current) {
          const t = Math.min(1, warpTimer.current / 1.5);
          shipPos.current.lerpVectors(warpOrigin.current, warpTarget.current, t);
          shipVel.current.set(0, 0, 0);
        }
        if (warpTimer.current > 1.5) {
          warpStage.current = 'arriving';
          warpTimer.current = 0;
        }
      } else if (warpStage.current === 'arriving') {
        if (warpTimer.current > 0.8) {
          warpStage.current = 'idle';
          warpTimer.current = 0;
          warpOrigin.current = null;
          warpTarget.current = null;
        }
      }
    } else {
      // normal physics
      const shipState = {
        position: shipPos.current,
        velocity: shipVel.current,
        quaternion: shipQuat.current,
        angular: shipAng.current,
      };
      // @ts-ignore
      stepShip(shipState, spec, inp, flightMode, mouseDelta.current, sensitivity, dt, true);
      mouseDelta.current.x = 0;
      mouseDelta.current.y = 0;

      // Collision with planets
      for (const d of DESTINATIONS) {
        const dd = shipPos.current.distanceTo(d.position);
        const minD = d.radius + 0.6;
        if (dd < minD) {
          const push = d.position.clone().sub(shipPos.current).normalize().multiplyScalar(minD - dd);
          shipPos.current.sub(push);
          // damp velocity
          shipVel.current.multiplyScalar(0.3);
        }
      }
      // Sun collision
      if (shipPos.current.length() < 4) {
        const n = shipPos.current.clone().normalize();
        shipPos.current.copy(n.multiplyScalar(4));
        shipVel.current.multiplyScalar(0.3);
      }
    }

    // Docking check
    const station = destinationById('station')!;
    const distStation = shipPos.current.distanceTo(station.position);
    if (!docked.current && distStation < 2.2) {
      // alignment & velocity
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(shipQuat.current);
      const toStation = station.position.clone().sub(shipPos.current).normalize();
      const align = fwd.dot(toStation);
      const speed = shipVel.current.length();
      if (align > 0.85 && speed < 2) {
        docked.current = true;
        shipVel.current.set(0, 0, 0);
        onMission('dock');
      }
    }
    if (docked.current && distStation > 3) {
      docked.current = false;
    }

    // Check missions
    checkMissions(shipPos.current);

    // Camera update
    const pos = shipPos.current;
    const quat = shipQuat.current;
    if (cameraMode === 'chase') {
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(quat);
      const desiredCam = pos.clone().add(fwd.clone().multiplyScalar(-8)).add(new THREE.Vector3(0, 3, 0));
      camera.position.lerp(desiredCam, 0.1);
      camera.quaternion.slerp(quat, 0.1);
    } else if (cameraMode === 'firstperson') {
      camera.position.copy(pos);
      camera.quaternion.copy(quat);
      // offset slightly forward
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(quat);
      camera.position.add(fwd.clone().multiplyScalar(0.5));
    } else if (cameraMode === 'cinematic') {
      cinematicAngle.current += dt * 0.3;
      const r = 12;
      camera.position.set(pos.x + Math.cos(cinematicAngle.current) * r, pos.y + 6, pos.z + Math.sin(cinematicAngle.current) * r);
      camera.lookAt(pos);
    } else if (cameraMode === 'freelook') {
      // orbit around ship with freeLookAngles
      const r = 10;
      const th = freeLookAngles.current.theta;
      const ph = freeLookAngles.current.phi;
      camera.position.set(pos.x + r * Math.sin(ph) * Math.cos(th), pos.y + r * Math.cos(ph), pos.z + r * Math.sin(ph) * Math.sin(th));
      camera.lookAt(pos);
    }

    // Update ship group transform
    if (shipGroup.current) {
      shipGroup.current.position.copy(pos);
      shipGroup.current.quaternion.copy(quat);
    }

    // Exhaust particles update (simple: scale based on thrust)
    if (exhaustRef.current) {
      const thrusting = inp.forward || inp.boost;
      exhaustRef.current.visible = thrusting;
      exhaustRef.current.scale.setScalar(thrusting ? 1 : 0.3);
    }

    // Station rotation
    if (stationGroup.current) {
      stationGroup.current.rotation.y += dt * 0.2;
    }

    // Nearest
    const n = nearestDest(pos);
    const destObj = selectedDest ? destinationById(selectedDest) : null;
    const distToDest = destObj ? pos.distanceTo(destObj.position) : 0;

    // heading
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(quat);
    const heading = (Math.atan2(fwd.x, -fwd.z) * 180) / Math.PI;

    // warp stage string
    const warpStr = warpStage.current;

    onHud({
      velocity: shipVel.current.length(),
      throttle: inp.forward ? (inp.boost ? 1 : 0.6) : inp.backward ? -0.4 : 0,
      boost: inp.boost,
      flightMode,
      heading,
      nearest: n.dest ? n.dest.name : '—',
      dest: destObj ? destObj.name : null,
      distToDest,
      cameraMode,
      autopilotStage: autopilot ? apStage.current : 'idle',
      assisting: flightMode === 'assisted',
      fps: fpsAcc.current,
      warp: warpStr,
      docked: docked.current,
    });
  });

  const asteroidColor = quality === 'low' ? '#888' : '#aaa';

  return (
    <>
      <ambientLight intensity={0.25} />
      <pointLight position={[0, 0, 0]} intensity={3} color="#fff5e0" distance={60} />
      <directionalLight position={[5, 5, 5]} intensity={0.4} />

      {/* Sun */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[2.2, 32, 32]} />
        <meshBasicMaterial color="#ffdd88" />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[2.6, 24, 24]} />
        <meshBasicMaterial color="#ffaa44" transparent opacity={0.18} />
      </mesh>

      {/* Planets */}
      {planets.map((p) => {
        const pos = planetPos(p);
        return (
          <group key={p.id} position={pos}>
            <mesh>
              <sphereGeometry args={[Math.max(0.15, p.displayRadius * 0.6), 24, 24]} />
              <meshStandardMaterial color={p.color} map={null} roughness={0.8} />
            </mesh>
          </group>
        );
      })}

      {/* Pluto */}
      <mesh position={destinationById('pluto')!.position}>
        <sphereGeometry args={[0.18, 16, 16]} />
        <meshStandardMaterial color="#b8b2a8" roughness={0.9} />
      </mesh>

      {/* Moon */}
      <mesh position={destinationById('moon')!.position}>
        <sphereGeometry args={[0.2, 16, 16]} />
        <meshStandardMaterial color="#d9dce4" roughness={0.9} />
      </mesh>

      {/* Asteroid belt */}
      <instancedMesh ref={asteroidMesh} args={[undefined, undefined, asteroidCount]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color={asteroidColor} roughness={0.9} />
      </instancedMesh>

      {/* Space station */}
      <group ref={stationGroup} position={destinationById('station')!.position}>
        {/* main body */}
        <mesh>
          <cylinderGeometry args={[0.6, 0.6, 2.4, 12]} />
          <meshStandardMaterial color="#9aa4b2" metalness={0.7} roughness={0.3} />
        </mesh>
        {/* solar panels */}
        <mesh position={[1.4, 0, 0]}>
          <boxGeometry args={[2, 0.05, 0.8]} />
          <meshStandardMaterial color="#1a3a6b" metalness={0.4} roughness={0.5} emissive="#0a1a3a" />
        </mesh>
        <mesh position={[-1.4, 0, 0]}>
          <boxGeometry args={[2, 0.05, 0.8]} />
          <meshStandardMaterial color="#1a3a6b" metalness={0.4} roughness={0.5} emissive="#0a1a3a" />
        </mesh>
        {/* rotating ring */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.1, 0.08, 8, 24]} />
          <meshStandardMaterial color="#c9d1da" metalness={0.8} roughness={0.2} />
        </mesh>
        {/* nav light */}
        <mesh position={[0, 1.4, 0]}>
          <sphereGeometry args={[0.08, 8, 8]} />
          <meshBasicMaterial color="#ff4444" />
        </mesh>
      </group>

      {/* Ship */}
      <group ref={shipGroup}>
        {shipClass === 'pathfinder' && (
          <>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.35, 1.6, 8]} />
              <meshStandardMaterial color="#cfd6e0" metalness={0.7} roughness={0.25} />
            </mesh>
            <mesh position={[0, -0.15, 0.3]}>
              <boxGeometry args={[0.6, 0.12, 0.5]} />
              <meshStandardMaterial color="#8a93a3" metalness={0.6} roughness={0.3} />
            </mesh>
          </>
        )}
        {shipClass === 'velocity' && (
          <>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.22, 2.2, 6]} />
              <meshStandardMaterial color="#9fb8ff" metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0, 0.6]}>
              <boxGeometry args={[1.2, 0.06, 0.4]} />
              <meshStandardMaterial color="#7f9bff" metalness={0.7} roughness={0.25} />
            </mesh>
          </>
        )}
        {shipClass === 'titan' && (
          <>
            <mesh>
              <boxGeometry args={[0.9, 0.5, 1.6]} />
              <meshStandardMaterial color="#b0a08a" metalness={0.6} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.35, -0.2]}>
              <boxGeometry args={[0.5, 0.25, 0.8]} />
              <meshStandardMaterial color="#8a7a60" metalness={0.5} roughness={0.4} />
            </mesh>
          </>
        )}
        {/* nav lights */}
        <mesh position={[0.4, 0, -0.2]}>
          <sphereGeometry args={[0.05, 6, 6]} />
          <meshBasicMaterial color="#ff3333" />
        </mesh>
        <mesh position={[-0.4, 0, -0.2]}>
          <sphereGeometry args={[0.05, 6, 6]} />
          <meshBasicMaterial color="#33ff66" />
        </mesh>
        {/* exhaust */}
        <points ref={exhaustRef} position={[0, 0, 0.9]}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[new Float32Array([0,0,0, 0.1,0,0.2, -0.1,0,0.2, 0,0.1,0.3]), 3]} count={4} />
          </bufferGeometry>
          <pointsMaterial color="#ffaa66" size={0.15} transparent opacity={0.9} />
        </points>
      </group>

      {/* Starfield */}
      <Starfield count={quality === 'low' ? 1200 : quality === 'medium' ? 2400 : 4000} radius={180} size={0.9} tintMode="neutral" />

      {/* Destination markers */}
      {DESTINATIONS.map((d) => (
        <group key={`marker-${d.id}`} position={d.position}>
          <mesh>
            <ringGeometry args={[d.radius + 0.3, d.radius + 0.35, 24]} />
            <meshBasicMaterial color={selectedDest === d.id ? '#00ffaa' : '#4466aa'} transparent opacity={0.6} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}

      {/* Hyperspace star streaks (simple lines) */}
      {warpStage.current !== 'idle' && (
        <group>
          {Array.from({ length: 60 }).map((_, i) => {
            const a = (i / 60) * Math.PI * 2;
            const r = 40 + (i % 5) * 10;
            return (
              <mesh key={i} position={[Math.cos(a) * r, (i % 7) - 3, Math.sin(a) * r]} rotation={[0, a, 0]}>
                <boxGeometry args={[0.05, 0.05, 6]} />
                <meshBasicMaterial color="#aaccff" transparent opacity={0.6} />
              </mesh>
            );
          })}
        </group>
      )}
    </>
  );
}
