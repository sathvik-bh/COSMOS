import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { makeRandom } from '../lib/math';
import { galaxyTexture, starTexture } from './sprites';

type Galaxy = {
  pos: [number, number, number];
  scale: number;
  rotation: number;
  color: string;
  opacity: number;
};

const COLORS = ['#cfe0ff', '#ffe2c0', '#b9c8ff', '#f6d6ae', '#e6e9ff'];

export function FrontierScene({ reduced }: { reduced: boolean }) {
  const group = useRef<THREE.Group>(null);
  const glx = useMemo(galaxyTexture, []);
  const star = useMemo(starTexture, []);

  const galaxies = useMemo<Galaxy[]>(() => {
    const rand = makeRandom(211);
    return Array.from({ length: 46 }, (_, i) => {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 22 + Math.pow(rand(), 0.7) * 58;
      return {
        pos: [
          Math.sin(phi) * Math.cos(theta) * r,
          Math.sin(phi) * Math.sin(theta) * r * 0.6,
          Math.cos(phi) * r - 10,
        ],
        scale: 2.6 + rand() * 7,
        rotation: rand() * Math.PI * 2,
        color: COLORS[i % COLORS.length],
        opacity: 0.55 + rand() * 0.4,
      };
    });
  }, []);

  const web = useMemo(() => {
    const rand = makeRandom(311);
    const nodes: THREE.Vector3[] = [];
    for (let i = 0; i < 120; i++) {
      nodes.push(
        new THREE.Vector3(
          (rand() - 0.5) * 90,
          (rand() - 0.5) * 54,
          (rand() - 0.5) * 80 - 10,
        ),
      );
    }
    const positions: number[] = [];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        if (nodes[i].distanceTo(nodes[j]) < 16 && rand() > 0.74) {
          positions.push(...nodes[i].toArray(), ...nodes[j].toArray());
        }
      }
    }
    const pointsGeo = new THREE.BufferGeometry();
    const p = new Float32Array(nodes.length * 3);
    nodes.forEach((n, i) => p.set(n.toArray(), i * 3));
    pointsGeo.setAttribute('position', new THREE.BufferAttribute(p, 3));

    const linesGeo = new THREE.BufferGeometry();
    linesGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

    return { nodes, pointsGeo, linesGeo };
  }, []);

  useEffect(() => () => {
    web.pointsGeo.dispose();
    web.linesGeo.dispose();
  }, [web]);

  useFrame((_, delta) => {
    if (group.current && !reduced) group.current.rotation.y += Math.min(delta, 0.05) * 0.006;
  });

  return (
    <group ref={group}>
      <ambientLight intensity={0.2} />

      {galaxies.map((g, i) => (
        <sprite key={i} position={g.pos} scale={[g.scale, g.scale * 0.75, 1]}>
          <spriteMaterial
            map={glx}
            color={g.color}
            transparent
            opacity={g.opacity}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            rotation={g.rotation}
          />
        </sprite>
      ))}

      {/* The cosmic web: filaments of dark matter traced by galaxies. */}
      <lineSegments geometry={web.linesGeo}>
        <lineBasicMaterial
          color="#5f86c4"
          transparent
          opacity={0.09}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </lineSegments>
      <points geometry={web.pointsGeo}>
        <pointsMaterial
          map={star}
          size={0.75}
          sizeAttenuation
          color="#cfe0ff"
          transparent
          opacity={0.75}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* A bright foreground cluster, like Virgo. */}
      {[
        [14, -4, -24],
        [-20, 6, -34],
        [6, 9, -48],
      ].map((c, i) => (
        <group key={i} position={c as [number, number, number]}>
          <sprite scale={[7, 6, 1]}>
            <spriteMaterial
              map={glx}
              color="#dbe6ff"
              transparent
              opacity={0.5}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
          {Array.from({ length: 7 }, (_, k) => {
            const a = (k / 7) * Math.PI * 2;
            return (
              <sprite key={k} position={[Math.cos(a) * 2.2, Math.sin(a) * 1.5, (k % 3) * 0.5]} scale={[1.5, 1.3, 1]}>
                <spriteMaterial
                  map={glx}
                  color="#e8eeff"
                  transparent
                  opacity={0.6}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              </sprite>
            );
          })}
        </group>
      ))}
    </group>
  );
}
