import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { makeRandom } from '../lib/math';
import { glowTexture } from './sprites';

const ARMS = 4;
const RADIUS = 12;

/** A barred spiral of points: density and colour follow the real structure. */
export function GalaxyScene({ count, reduced }: { count: number; reduced: boolean }) {
  const galaxy = useRef<THREE.Group>(null);
  const glow = useMemo(glowTexture, []);

  const geometry = useMemo(() => {
    const rand = makeRandom(41);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const warm = new THREE.Color('#ffd9a3');
    const cool = new THREE.Color('#a8c8ff');
    const white = new THREE.Color('#ffffff');
    const c = new THREE.Color();

    for (let i = 0; i < count; i++) {
      // A third of the stars form the central bulge.
      const bulge = rand() < 0.22;
      const arm = Math.floor(rand() * ARMS);
      const t = bulge ? Math.pow(rand(), 2.6) : Math.pow(rand(), 0.62);
      const r = t * RADIUS;
      const spread = bulge ? 0.35 : 0.1 + t * 0.32;
      const angle =
        arm * ((Math.PI * 2) / ARMS) +
        r * 0.58 +
        (rand() - 0.5) * spread +
        (bulge ? rand() * Math.PI * 2 : 0);

      const jitter = bulge ? Math.pow(rand(), 1.6) * 1.3 : (rand() - 0.5) * 0.32;
      positions[i * 3] = Math.cos(angle) * (r + jitter);
      positions[i * 3 + 1] = (rand() - 0.5) * (bulge ? 1.4 : 0.42) * (1 - t * 0.5);
      positions[i * 3 + 2] = Math.sin(angle) * (r + jitter);

      const mix = Math.pow(t, 0.55);
      c.copy(warm).lerp(cool, mix);
      if (rand() > 0.92) c.lerp(white, 0.7);
      const b = 0.5 + rand() * 0.5;
      colors[i * 3] = c.r * b;
      colors[i * 3 + 1] = c.g * b;
      colors[i * 3 + 2] = c.b * b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [count]);

  useEffect(() => () => { geometry.dispose(); }, [geometry]);

  useFrame((_, delta) => {
    if (galaxy.current && !reduced) galaxy.current.rotation.y += Math.min(delta, 0.05) * 0.012;
  });

  return (
    <group ref={galaxy} rotation={[0, 0, 0.04]}>
      <points geometry={geometry} rotation={[0, 0, 0]}>
        <pointsMaterial
          size={0.055}
          sizeAttenuation
          vertexColors
          transparent
          opacity={0.95}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* The core: a warm glow, brightest at the centre. */}
      <sprite scale={[6.6, 6.6, 1]}>
        <spriteMaterial
          map={glow}
          color="#ffe6c4"
          transparent
          opacity={1}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite scale={[14, 14, 1]}>
        <spriteMaterial
          map={glow}
          color="#ffb46e"
          transparent
          opacity={0.2}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  );
}
