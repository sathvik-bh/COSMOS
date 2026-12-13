import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { makeRandom } from '../lib/math';
import { starTexture } from './sprites';

type Props = {
  count: number;
  /** Radius of the shell the stars are scattered in. */
  radius?: number;
  opacity?: number;
  size?: number;
  /** Bias the palette toward warm or cool stars. */
  tintMode?: 'neutral' | 'warm' | 'cool';
};

/**
 * One point cloud. Stars never twinkle individually (no per-frame attribute
 * writes), so this stays cheap even at 6,500 points.
 */
export function Starfield({ count, radius = 180, opacity = 1, size = 0.95, tintMode = 'neutral' }: Props) {
  const geometry = useMemo(() => {
    const rand = makeRandom(97);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
          const starColor = new THREE.Color();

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
      if (tintMode === 'warm') {
        if (roll > 0.88) starColor.set('#ffd9b0');
        else if (roll > 0.7) starColor.set('#ffe8c8');
        else starColor.set('#ffffff');
      } else if (tintMode === 'cool') {
        if (roll > 0.85) starColor.set('#bcd3ff');
        else if (roll > 0.65) starColor.set('#a8c8ff');
        else starColor.set('#e6ecff');
      } else {
        if (roll > 0.93) starColor.set('#ffd9b0');
        else if (roll > 0.78) starColor.set('#bcd3ff');
        else starColor.set('#ffffff');
      }
      const brightness = 0.35 + rand() * 0.65;
      colors[i * 3] = starColor.r * brightness;
      colors[i * 3 + 1] = starColor.g * brightness;
      colors[i * 3 + 2] = starColor.b * brightness;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [count, radius, tintMode]);

  const map = useMemo(starTexture, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <points geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        map={map}
        size={size}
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
