import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { glowTexture } from './sprites';

const BACKDROP_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const BACKDROP_FRAG = `
uniform vec2 uRes;
uniform float uTime;
varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
vec3 starField(vec2 uv, float density, float scale, float brightness) {
  vec2 g = uv * scale;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float h = hash(id);
  float star = smoothstep(0.055, 0.0, length(f)) * step(1.0 - density, h);
  float twinkle = 0.75 + 0.25 * sin(uTime * (0.6 + h) + h * 40.0);
  vec3 tint = mix(vec3(0.68, 0.8, 1.0), vec3(1.0, 0.87, 0.72), hash(id + 9.0));
  return tint * star * twinkle * brightness;
}

void main() {
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 uv = (vUv - 0.5) * vec2(aspect, 1.0) * 2.0;
  float r = length(uv);

  // Gravitational lensing approximation: the sample point is pushed outward,
  // so background stars smear around the shadow into a ring.
  float bend = 0.072 / (r * r + 0.015);
  vec2 warped = uv * (1.0 + bend);

  vec3 col = vec3(0.0);
  col += starField(warped, 0.012, 16.0, 0.85);
  col += starField(warped, 0.02, 38.0, 0.55);
  col += starField(warped, 0.03, 6.0, 0.35);

  // A faint galactic band behind everything.
  float band = smoothstep(0.55, 0.0, abs(warped.y * 0.55 + 0.18));
  col += vec3(0.07, 0.1, 0.2) * band * 0.7;
  col += vec3(0.02, 0.03, 0.06);

  // Photon ring: light that orbited the hole before escaping.
  float ring = smoothstep(0.028, 0.0, abs(r - 0.235)) * 1.4;
  ring += smoothstep(0.1, 0.0, abs(r - 0.235)) * 0.22;
  col += vec3(1.0, 0.79, 0.55) * ring;

  gl_FragColor = vec4(col, 1.0);
}
`;

const DISK_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const DISK_FRAG = `
uniform float uTime;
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
    p *= 2.11;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  if (r < 0.30 || r > 1.0) discard;
  float angle = atan(p.y, p.x);

  // Differential rotation: the inner edge orbits faster.
  float spin = angle + uTime * (0.55 / (r + 0.18));
  float lanes = fbm(vec2(spin * 3.0, r * 7.0) + uTime * 0.05);
  float fine = fbm(vec2(spin * 9.0, r * 18.0) - uTime * 0.1);
  float band = smoothstep(0.28, 0.85, lanes * 0.7 + fine * 0.5);
  band *= smoothstep(0.98, 0.55, r) * smoothstep(0.30, 0.42, r);

  // Doppler beaming: the approaching side is brighter.
  float doppler = 0.55 + 0.45 * cos(angle - 1.2);
  vec3 hot = vec3(1.0, 0.92, 0.76);
  vec3 cool = vec3(1.0, 0.24, 0.03);
  vec3 col = mix(cool, hot, pow(band, 2.0)) * (0.4 + band * 2.4) * doppler;

  gl_FragColor = vec4(col, band * 0.95);
}
`;

export function BlackHoleScene({ reduced }: { reduced: boolean }) {
  const size = useThree((s) => s.size);
  const disk = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const backdrop = useRef<THREE.ShaderMaterial>(null);
  const diskMat = useRef<THREE.ShaderMaterial>(null);
  const glow = useMemo(glowTexture, []);

  const backdropUniforms = useMemo(
    () => ({ uRes: { value: new THREE.Vector2(size.width, size.height) }, uTime: { value: 0 } }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const diskUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    backdropUniforms.uRes.value.set(size.width, size.height);
    backdropUniforms.uTime.value = t;
    diskUniforms.uTime.value = t;
    if (disk.current && !reduced) disk.current.rotation.z += Math.min(delta, 0.05) * 0.045;
    if (ring.current) {
      const pulse = 1 + Math.sin(t * 0.8) * 0.012;
      ring.current.scale.setScalar(pulse);
    }
  });

  return (
    <group>
      <ambientLight intensity={0.1} />

      {/* Distorted background: stars near the hole are pushed into a ring. */}
      <mesh position={[0, 0, -18]}>
        <planeGeometry args={[110, 66]} />
        <shaderMaterial
          ref={backdrop}
          vertexShader={BACKDROP_VERT}
          fragmentShader={BACKDROP_FRAG}
          uniforms={backdropUniforms}
          depthWrite={false}
        />
      </mesh>

      {/* The event horizon: a sphere that emits nothing. */}
      <mesh>
        <sphereGeometry args={[1.55, 64, 64]} />
        <meshBasicMaterial color="#000000" />
      </mesh>

      <group rotation={[1.16, 0, -0.2]}>
        <mesh ref={disk}>
          <planeGeometry args={[9, 9]} />
          <shaderMaterial
            ref={diskMat}
            vertexShader={DISK_VERT}
            fragmentShader={DISK_FRAG}
            uniforms={diskUniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* Photon ring, face-on, with glow. */}
      <mesh ref={ring} position={[0, 0, 0.02]}>
        <ringGeometry args={[1.63, 1.72, 128]} />
        <meshBasicMaterial
          color="#ffd6a8"
          transparent
          opacity={0.7}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <sprite scale={[6.4, 6.4, 1]}>
        <spriteMaterial
          map={glow}
          color="#ffbe86"
          transparent
          opacity={0.35}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  );
}
