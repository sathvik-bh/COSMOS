import { useMemo } from 'react';
import * as THREE from 'three';
import { makeRandom } from '../lib/math';
import { starTexture } from './sprites';

type Props = {
  count: number;
  /** Radius of the shell the stars are scattered in. */
  radius?: number;
  opacity?: number;
};

/**
 * One point cloud. Stars never twinkle individually (no per-frame attribute
 * writes), so this stays cheap even at 6,500 points.
 */
export function Starfield({ count, radius = 180, opacity = 1 }: Props) {
  const geometry = useMemo(() => {
    const rand = makeRandom(97);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const tint = new THREE.Color();

    for (let i = 0; i < count; i++) {
      // Uniform direction on a shell with some depth variance.
      const u = rand() * 2 - 1;
      const theta = rand() * Math.PI * 2;
      const r = radius * (0.35 + Math.pow(rand(), 0.6) * 0.65);
      const s = Math.sqrt(1 - u * u);
      positions[i * 3] = Math.cos(theta) * s * r;
      positions[i * 3 + 1] = u * r * 0.75;
      positions[i * 3 + 2] = Math.sin(theta) * s * r;

      const roll = rand();
      if (roll > 0.93) tint.set('#ffd9b0');
      else if (roll > 0.78) tint.set('#bcd3ff');
      else tint.set('#ffffff');
      const brightness = 0.35 + rand() * 0.65;
      colors[i * 3] = tint.r * brightness;
      colors[i * 3 + 1] = tint.g * brightness;
      colors[i * 3 + 2] = tint.b * brightness;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [count, radius]);

  const map = useMemo(starTexture, []);

  return (
    <points geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        map={map}
        size={0.95}
        sizeAttenuation
        vertexColors
        transparent
        opacity={opacity}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
