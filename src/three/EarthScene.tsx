import { useEffect, useMemo, useRef, useState } from 'react';
import { Html, Line, useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { hotspots } from '../content';

const R = 1;
const MOON_ORBIT = 3.4;

function latLon(latDeg: number, lonDeg: number, radius: number) {
  const lat = THREE.MathUtils.degToRad(latDeg);
  const lon = THREE.MathUtils.degToRad(lonDeg);
  return new THREE.Vector3(
    Math.cos(lat) * Math.cos(lon) * radius,
    Math.sin(lat) * radius,
    Math.cos(lat) * Math.sin(lon) * radius,
  );
}

/** Positions chosen to sit over recognisable features. */
const MARKS = [
  { id: 'atmosphere', pos: latLon(28, -35, 1.03) },
  { id: 'oceans', pos: latLon(-18, 155, 1.03) },
];

const ORBIT_POINTS = Array.from({ length: 128 }, (_, i) => {
  const a = (i / 128) * Math.PI * 2;
  return new THREE.Vector3(Math.cos(a) * MOON_ORBIT, 0, Math.sin(a) * MOON_ORBIT);
});

/** A fresnel shell: the atmosphere rim. */
function Atmosphere() {
  const uniforms = useMemo(() => ({ uColor: { value: new THREE.Color('#4f9dff') } }), []);
  return (
    <mesh scale={1.045}>
      <sphereGeometry args={[R, 64, 64]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vNormal;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 uColor;
          varying vec3 vNormal;
          void main() {
            float rim = pow(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.2);
            gl_FragColor = vec4(uColor * rim * 1.9, rim);
          }
        `}
        side={THREE.BackSide}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

export function EarthScene({ reduced }: { reduced: boolean }) {
  const [day, night, clouds, moonMap] = useTexture([
    '/textures/2k_earth_daymap.jpg',
    '/textures/2k_earth_nightmap.jpg',
    '/textures/2k_earth_clouds.jpg',
    '/textures/2k_moon.jpg',
  ]);
  const earth = useRef<THREE.Group>(null);
  const cloudGroup = useRef<THREE.Mesh>(null);
  const moon = useRef<THREE.Group>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    [day, night, clouds, moonMap].forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      t.needsUpdate = true;
    });
  }, [day, night, clouds, moonMap]);

  useFrame((_, delta) => {
    const d = Math.min(delta, 0.05);
    if (!reduced) {
      if (earth.current) earth.current.rotation.y += d * 0.035;
      if (cloudGroup.current) cloudGroup.current.rotation.y += d * 0.008;
      if (moon.current) moon.current.rotation.y += d * 0.06;
    }
  });

  return (
    <group>
      {/* Sunlight from the right, a cool rim from behind to keep the night side legible. */}
      <ambientLight intensity={0.16} />
      <directionalLight position={[5, 2.2, 3]} intensity={2.6} color="#fff6e8" />
      <directionalLight position={[-4, -1, -5]} intensity={0.32} color="#7fa8ff" />
      <pointLight position={[-3, 1.5, 3]} intensity={2.2} color="#8ab8ff" distance={14} />

      <group ref={earth} rotation={[0, 2.6, 0]}>
        <mesh>
          <sphereGeometry args={[R, 96, 96]} />
          <meshStandardMaterial
            map={day}
            emissiveMap={night}
            emissive="#ffca85"
            emissiveIntensity={0.55}
            roughness={0.86}
            metalness={0.02}
          />
        </mesh>

        <mesh ref={cloudGroup} scale={1.008}>
          <sphereGeometry args={[R, 72, 72]} />
          <meshStandardMaterial
            map={clouds}
            transparent
            opacity={0.55}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            roughness={1}
          />
        </mesh>

        <Atmosphere />

        {MARKS.map((mark) => {
          const info = hotspots.find((h) => h.id === mark.id)!;
          return (
            <Html key={mark.id} position={mark.pos} center zIndexRange={[20, 0]}>
              <div className="relative" style={{ transform: 'translateZ(0)' }}>
                <button
                  type="button"
                  aria-label={`${info.title}: open hotspot`}
                  aria-expanded={open === mark.id}
                  onClick={() => setOpen((v) => (v === mark.id ? null : mark.id))}
                  className={`group grid size-6 place-items-center rounded-full transition-colors ${
                    open === mark.id ? 'bg-ion/30' : 'bg-white/10 hover:bg-white/25'
                  }`}
                >
                  <span className="size-1.5 rounded-full bg-white shadow-[0_0_10px_rgba(111,182,255,0.9)]" />
                </button>
                {open === mark.id && (
                  <div className="panel absolute top-8 left-1/2 w-[min(64vw,15rem)] -translate-x-1/2 p-3 text-left">
                    <p className="mono text-ion">{info.title}</p>
                    <p className="mt-2 text-[0.75rem] leading-relaxed text-haze/80">{info.body}</p>
                  </div>
                )}
              </div>
            </Html>
          );
        })}
      </group>

      <Line
        points={ORBIT_POINTS.map((p) => [p.x, p.y, p.z] as [number, number, number])}
        color="#7d90b0"
        transparent
        opacity={0.22}
        lineWidth={1}
      />

      <group ref={moon}>
        <mesh position={[MOON_ORBIT, 0.05, 0]}>
          <sphereGeometry args={[0.27, 64, 64]} />
          <meshStandardMaterial map={moonMap} roughness={1} metalness={0} />
        </mesh>
        <Html position={[MOON_ORBIT, 0.55, 0]} center zIndexRange={[20, 0]}>
          <div className="relative">
            <button
              type="button"
              aria-label="The Moon: open hotspot"
              aria-expanded={open === 'moon'}
              onClick={() => setOpen((v) => (v === 'moon' ? null : 'moon'))}
              className="mono rounded-full border border-white/25 bg-void/60 px-2 py-1 text-[0.55rem] whitespace-nowrap text-haze/80 transition-colors hover:border-ion/60 hover:text-white"
            >
              Moon
            </button>
            {open === 'moon' && (
              <div className="panel absolute top-7 left-1/2 w-[min(64vw,15rem)] -translate-x-1/2 p-3 text-left">
                <p className="mono text-ion">The Moon</p>
                <p className="mt-2 text-[0.75rem] leading-relaxed text-haze/80">
                  {hotspots.find((h) => h.id === 'moon')!.body}
                </p>
              </div>
            )}
          </div>
        </Html>
      </group>
    </group>
  );
}
