import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { galaxyTexture, glowTexture, starTexture } from './sprites';

/**
 * The opening view: a distant spiral coming into focus while the camera
 * drifts toward it. It is replaced by the Earth chapter when the visitor
 * presses Begin Exploration.
 */
export function DistantGalaxy({ reduced }: { reduced: boolean }) {
  const galaxy = useMemo(galaxyTexture, []);
  const glow = useMemo(glowTexture, []);
  const star = useMemo(starTexture, []);
  const sprite = useRef<THREE.Sprite>(null);
  const haze = useRef<THREE.Sprite>(null);
  const started = useRef(0);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    started.current += Math.min(delta, 0.05);
    if (sprite.current) {
      const focus = Math.min(1, started.current / 8);
      sprite.current.scale.setScalar(18 + focus * 12);
      sprite.current.material.opacity = 0.5 + focus * 0.5;
      if (!reduced) sprite.current.material.rotation += Math.min(delta, 0.05) * 0.015;
    }
    if (haze.current) {
      haze.current.scale.setScalar(44 + Math.sin(t * 0.15) * 2);
    }
  });

  return (
    <group>
      <ambientLight intensity={0.3} />
      <sprite ref={haze} position={[-1, 0.4, -42]} scale={[44, 44, 1]}>
        <spriteMaterial
          map={glow}
          color="#5d86c8"
          transparent
          opacity={0.16}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite ref={sprite} position={[1.8, -6.2, -40]} scale={[18, 18, 1]}>
        <spriteMaterial
          map={galaxy}
          color="#dbe7ff"
          transparent
          opacity={0.5}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite position={[1.8, -6.2, -39.9]} scale={[6, 6, 1]}>
        <spriteMaterial
          map={glow}
          color="#ffe4c2"
          transparent
          opacity={0.7}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite position={[1.6, 0.4, -40]} scale={[0.8, 0.8, 1]}>
        <spriteMaterial
          map={star}
          color="#cfe2ff"
          transparent
          opacity={0.9}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  );
}
