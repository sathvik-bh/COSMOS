import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { makeRandom } from '../lib/math';
import { starTexture } from './sprites';

const VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAG = `
uniform float uTime;
uniform float uSeed;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uOpacity;
varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(233.34, 851.73));
  p += dot(p, p + 23.45);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  // Soft circular mask so the card edges never show.
  float mask = smoothstep(1.0, 0.25, r);
  float n = fbm(p * 2.2 + uSeed + vec2(uTime * 0.012, uTime * -0.008));
  n += 0.5 * fbm(p * 4.6 - uSeed * 1.7 + vec2(uTime * -0.02, uTime * 0.01));
  float density = smoothstep(0.38, 1.15, n) * mask;
  float veil = smoothstep(0.2, 0.7, fbm(p * 1.3 + uSeed * 3.0)) * mask;
  vec3 col = mix(uColorA, uColorB, smoothstep(0.35, 0.95, n));
  col += vec3(0.9, 0.72, 0.95) * pow(density, 3.0) * 0.5;
  gl_FragColor = vec4(col, density * uOpacity + veil * 0.06);
}
`;

type Cloud = {
  pos: [number, number, number];
  scale: number;
  rot: [number, number, number];
  seed: number;
  a: string;
  b: string;
  opacity: number;
};

const PALETTES: [string, string][] = [
  ['#2b4fa8', '#c96a9a'],
  ['#1d3c78', '#e08b5f'],
  ['#3a5fb0', '#8fd4e8'],
  ['#5a2f6e', '#d08bbd'],
];

export function NebulaScene({
  count,
  reduced,
}: {
  count: number;
  reduced: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const materials = useRef<THREE.ShaderMaterial[]>([]);

  const clouds = useMemo<Cloud[]>(() => {
    const rand = makeRandom(19);
    return Array.from({ length: count }, (_, i) => {
      const palette = PALETTES[i % PALETTES.length];
      const angle = rand() * Math.PI * 2;
      const radius = 3 + Math.pow(rand(), 0.6) * 13;
      return {
        pos: [Math.cos(angle) * radius, (rand() - 0.5) * 10, Math.sin(angle) * radius - 6],
        scale: 9 + rand() * 16,
        rot: [(rand() - 0.5) * 0.9, rand() * Math.PI * 2, (rand() - 0.5) * 0.9],
        seed: rand() * 40,
        a: palette[0],
        b: palette[1],
        opacity: 0.32 + rand() * 0.32,
      };
    });
  }, [count]);

  const uniforms = useMemo(
    () =>
      clouds.map((c) => ({
        uTime: { value: 0 },
        uSeed: { value: c.seed },
        uColorA: { value: new THREE.Color(c.a) },
        uColorB: { value: new THREE.Color(c.b) },
        uOpacity: { value: c.opacity },
      })),
    [clouds],
  );

  const dustGeo = useMemo(() => {
    const rand = makeRandom(73);
    const n = 700;
    const positions = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const angle = rand() * Math.PI * 2;
      const radius = 2 + rand() * 18;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = (rand() - 0.5) * 12;
      positions[i * 3 + 2] = Math.sin(angle) * radius - 6;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  const star = useMemo(starTexture, []);

  useEffect(() => () => { dustGeo.dispose(); }, [dustGeo]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    materials.current.forEach((m) => {
      if (m) m.uniforms.uTime.value = t;
    });
    if (group.current && !reduced) {
      group.current.rotation.y += Math.min(delta, 0.05) * 0.008;
    }
  });

  return (
    <group ref={group}>
      <ambientLight intensity={0.4} />
      <pointLight position={[0, 3, 6]} intensity={12} color="#9fc4ff" decay={1.4} />
      <pointLight position={[-6, -2, -4]} intensity={10} color="#ff9a76" decay={1.4} />

      {clouds.map((c, i) => (
        <mesh key={i} position={c.pos} rotation={c.rot} scale={[c.scale, c.scale * 0.8, 1]}>
          <planeGeometry args={[1, 1]} />
          <shaderMaterial
            ref={(m) => {
              if (m) materials.current[i] = m as THREE.ShaderMaterial;
            }}
            vertexShader={VERT}
            fragmentShader={FRAG}
            uniforms={uniforms[i]}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      <points geometry={dustGeo}>
        <pointsMaterial
          map={star}
          size={0.22}
          sizeAttenuation
          color="#ffd9b8"
          transparent
          opacity={0.8}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* A few bright, newly formed stars light the dust. */}
      {[
        [2.5, 1.4, -2],
        [-4.2, -1.2, -4],
        [5.5, -2.4, -8],
      ].map((p) => (
        <sprite key={p.join()} position={p as [number, number, number]} scale={[2.4, 2.4, 1]}>
          <spriteMaterial
            map={star}
            color="#dce9ff"
            transparent
            opacity={0.8}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      ))}
    </group>
  );
}
