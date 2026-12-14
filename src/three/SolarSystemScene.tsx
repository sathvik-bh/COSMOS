import { useEffect, useMemo, useRef } from 'react';
import { Html, Line, OrbitControls, useTexture } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { planets, sun } from '../data/planets';
import { useCosmos } from '../store';
import { glowTexture } from './sprites';
import type { Quality } from '../lib/quality';

const TEXTURE_URLS = [
  ...planets.map((p) => p.texture),
  '/textures/2k_sun.jpg',
  '/textures/2k_saturn_ring_alpha.png',
];

const MOON_SCALE = 0.2;
const UNIT_ORBIT = Array.from({ length: 180 }, (_, i) => {
  const a = (i / 180) * Math.PI * 2;
  return new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
});

function orbitPoints() {
  return UNIT_ORBIT.map((p) => [p.x, p.y, p.z] as [number, number, number]);
}

/** 600 rocks in one instanced draw, between Mars and Jupiter. */
function AsteroidBelt({ count, morph }: { count: number; morph: React.RefObject<number> }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const group = useRef<THREE.Group>(null);

  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 1 + (Math.random() - 0.5) * 0.12;
      dummy.position.set(Math.cos(angle) * radius, (Math.random() - 0.5) * 0.18, Math.sin(angle) * radius);
      dummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      const s = 0.4 + Math.random() * 1.4;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [count]);

  useFrame(() => {
    if (group.current) {
      const scale = THREE.MathUtils.lerp(11.5, 7.9, morph.current ?? 0);
      group.current.scale.setScalar(scale);
      group.current.rotation.y += 0.0006;
    }
  });

  return (
    <group ref={group}>
      <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
        <dodecahedronGeometry args={[0.0085, 0]} />
        <meshStandardMaterial color="#8f887b" roughness={1} metalness={0.05} />
      </instancedMesh>
    </group>
  );
}

export function SolarSystemScene({
  quality,
  reduced,
}: {
  quality: Quality;
  reduced: boolean;
}) {
  const textures = useTexture(TEXTURE_URLS);
  const sunMap = textures[planets.length];
  const ringMap = textures[planets.length + 1];
  const glow = useMemo(glowTexture, []);

  const explorer = useCosmos((s) => s.explorer);
  const selected = useCosmos((s) => s.selected);
  const select = useCosmos((s) => s.select);
  const orbits = useCosmos((s) => s.orbits);
  const paused = useCosmos((s) => s.paused);
  const speed = useCosmos((s) => s.speed);
  const relative = useCosmos((s) => s.relative);
  const cameraNonce = useCosmos((s) => s.cameraNonce);

  const camera = useThree((s) => s.camera);
  const sunGroup = useRef<THREE.Group>(null);
  const corona = useRef<THREE.Sprite>(null);
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const anchors = useRef<Record<string, THREE.Group | null>>({});
  const meshes = useRef<Record<string, THREE.Mesh | null>>({});
  const labels = useRef<Record<string, THREE.Group | null>>({});
  const orbitLines = useRef<Record<string, THREE.Group | null>>({});
  const morph = useRef(0);
  const sim = useRef(4);

  useEffect(() => {
    textures.forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
    });
  }, [textures]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const d = Math.min(delta, 0.05);
    morph.current = THREE.MathUtils.damp(morph.current, relative ? 1 : 0, 4, d);
    if (sunGroup.current && !reduced) sunGroup.current.rotation.y += d * 0.02;
    if (corona.current) {
      const s = 16 + Math.sin(t * 0.6) * 1.2;
      corona.current.scale.set(s, s, 1);
    }
    if (!paused) sim.current += d * speed * 0.55;
    const m = morph.current;

    planets.forEach((p) => {
      const orbit = THREE.MathUtils.lerp(p.displayOrbit, 3.2 + p.au * 1.32, m);
      const radius = THREE.MathUtils.lerp(p.displayRadius, (p.diameterKm / 12742) * MOON_SCALE, m);
      const angle = p.phase + sim.current * (0.5 / Math.pow(p.au, 0.85));

      const anchor = anchors.current[p.id];
      if (anchor) anchor.position.set(Math.cos(angle) * orbit, 0, Math.sin(angle) * orbit);

      const mesh = meshes.current[p.id];
      if (mesh) {
        mesh.scale.setScalar(radius / p.displayRadius);
        if (!reduced) mesh.rotation.y += d * (0.35 * (24 / Math.abs(p.rotationHours)) * speed + 0.05);
      }
      const label = labels.current[p.id];
      if (label) label.position.y = radius + 0.18 * Math.max(1, radius * 2);
      const orbitLine = orbitLines.current[p.id];
      if (orbitLine) orbitLine.scale.setScalar(orbit);
    });
  });

  // Explorer mode: hand the camera to OrbitControls and frame the whole system.
  useEffect(() => {
    if (!explorer) return;
    const controls = controlsRef.current;
    if (!controls) return;
    gsap.to(camera.position, {
      x: 0.001,
      y: relative ? 46 : 27,
      z: relative ? 74 : 44,
      duration: 1.5,
      ease: 'power2.inOut',
      onUpdate: () => controls.update(),
    });
    gsap.to(controls.target, { x: 0, y: 0, z: 0, duration: 1.5, onUpdate: () => controls.update() });
  }, [explorer, camera, cameraNonce, relative]);

  // Selecting a world flies the camera to it.
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls || !selected) return;
    const mesh = meshes.current[selected];
    if (!mesh) return;
    const world = mesh.getWorldPosition(new THREE.Vector3());
    const radius = Math.max(0.2, mesh.scale.x * (planets.find((p) => p.id === selected)?.displayRadius ?? 0.3));
    const offset = world
      .clone()
      .normalize()
      .multiplyScalar(radius * 5 + 1.4)
      .add(new THREE.Vector3(0, radius * 2.2 + 0.5, 0));
    controls.minDistance = 0.2;
    gsap.to(camera.position, {
      x: world.x + offset.x,
      y: world.y + offset.y,
      z: world.z + offset.z,
      duration: 1.35,
      ease: 'power2.inOut',
      onUpdate: () => controls.update(),
    });
    gsap.to(controls.target, {
      x: world.x,
      y: world.y,
      z: world.z,
      duration: 1.35,
      ease: 'power2.inOut',
      onUpdate: () => controls.update(),
    });
  }, [selected, camera]);

  const points = useMemo(orbitPoints, []);
  const pick = (id: string) => {
    select(id);
    useCosmos.getState().setInfoOpen(true);
  };

  return (
    <group>
      {/* A little fill so the night side of a planet still reads: space is dark,
          but this is a scientific visualisation, not a photograph. */}
      <ambientLight intensity={0.22} />
      <hemisphereLight args={['#a9c8ff', '#0a101c', 0.55]} />
      <pointLight position={[0, 0, 0]} intensity={38} decay={1.15} distance={140} color="#fff2da" />

      <group ref={sunGroup}>
        <mesh>
          <sphereGeometry args={[1.5, 64, 64]} />
          <meshBasicMaterial map={sunMap} color="#ffffff" />
        </mesh>
        <sprite scale={[8, 8, 1]}>
          <spriteMaterial
            map={glow}
            color="#ffd39a"
            transparent
            opacity={0.7}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
        <sprite ref={corona} scale={[16, 16, 1]}>
          <spriteMaterial
            map={glow}
            color="#ff9b52"
            transparent
            opacity={0.22}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
        <Html position={[0, 2.1, 0]} center zIndexRange={[10, 0]}>
          <span className="mono hidden text-[0.5rem] whitespace-nowrap text-sunlit/70 md:block">Sun</span>
        </Html>
      </group>

      {planets.map((p, i) => {
        const tex = textures[i];
        return (
          <group key={p.id}>
            <group ref={(el) => void (orbitLines.current[p.id] = el)}>
              {orbits && <Line points={points} color="#9fb4d8" transparent opacity={0.34} lineWidth={1} />}
            </group>
            <group ref={(el) => void (anchors.current[p.id] = el)}>
              <group ref={(el) => void (labels.current[p.id] = el)}>
                <Html center zIndexRange={[10, 0]}>
                  <button
                    type="button"
                    onClick={() => pick(p.id)}
                    title={`${p.name}: open planetary file`}
                    className={`mono rounded-full border border-white/15 bg-void/60 px-2 py-0.5 text-[0.45rem] whitespace-nowrap backdrop-blur-sm transition-colors ${
                      selected === p.id ? 'border-ion/60 bg-ion/20 text-white' : 'text-haze/90 hover:border-white/40 hover:text-white'
                    }`}
                  >
                    {p.name}
                  </button>
                </Html>
              </group>
              <group rotation={[0, 0, p.tilt ?? 0]}>
                <mesh
                  ref={(el) => void (meshes.current[p.id] = el)}
                  onClick={(e) => {
                    e.stopPropagation();
                    pick(p.id);
                  }}
                  onPointerOver={() => {
                    if (window.matchMedia('(hover: hover)').matches) document.body.style.cursor = 'pointer';
                  }}
                  onPointerOut={() => {
                    document.body.style.cursor = '';
                  }}
                >
                  <sphereGeometry args={[p.displayRadius, quality === 'low' ? 32 : 64, quality === 'low' ? 32 : 64]} />
                  <meshStandardMaterial map={tex} roughness={0.92} metalness={0.02} />
                </mesh>
                {p.ring && (
                  <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1, 1]}>
                    <ringGeometry args={[p.displayRadius * 1.35, p.displayRadius * 2.25, 128]} />
                    <meshStandardMaterial
                      alphaMap={ringMap}
                      color="#e8dfc8"
                      transparent
                      opacity={0.92}
                      side={THREE.DoubleSide}
                      depthWrite={false}
                      roughness={0.85}
                      metalness={0.02}
                      emissive="#c9b08a"
                      emissiveIntensity={0.12}
                    />
                  </mesh>
                )}
                {selected === p.id && (
                  <mesh rotation={[-Math.PI / 2, 0, 0]}>
                    <ringGeometry args={[p.displayRadius * 1.7, p.displayRadius * 1.78, 96]} />
                    <meshBasicMaterial color="#6fb6ff" transparent opacity={0.55} side={THREE.DoubleSide} />
                  </mesh>
                )}
              </group>
            </group>
          </group>
        );
      })}

      <AsteroidBelt count={quality === 'low' ? 240 : quality === 'medium' ? 420 : 640} morph={morph} />

      {explorer && (
        <OrbitControls
          ref={controlsRef}
          makeDefault
          enabled={explorer}
          enablePan={false}
          minDistance={1.5}
          maxDistance={relative ? 150 : 90}
          rotateSpeed={0.55}
          zoomSpeed={0.7}
          dampingFactor={0.06}
        />
      )}

      <Html position={[0, -1, 0]} center zIndexRange={[10, 0]}>
        <span className="sr-only">
          Solar system: {sun.name} and {planets.length} planets, in compressed scale.
        </span>
      </Html>
    </group>
  );
}
