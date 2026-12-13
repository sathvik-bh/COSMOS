import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { easeInOutCubic, clamp } from '../lib/math';
import { scrollState } from '../lib/scroll';
import { useCosmos } from '../store';

type Key = { at: number; pos: [number, number, number]; look: [number, number, number] };

/**
 * Scroll is arithmetic on progress: each chapter has three camera keys and the
 * rig interpolates between them. R3F damps the result, so the camera arrives
 * smoothly instead of copying the scrollbar exactly.
 */
const KEYS: Record<number, Key[]> = {
  0: [
    { at: 0, pos: [0, 0.5, 7.6], look: [0, 0, 0] },
    { at: 0.45, pos: [2.6, 1.1, 4.9], look: [0, 0.05, 0] },
    { at: 1, pos: [0.4, -0.35, 3.6], look: [0, 0, 0] },
  ],
  1: [
    { at: 0, pos: [0, 22, 36], look: [0, 0, 0] },
    { at: 0.5, pos: [15, 10, 23], look: [0, 0, 0] },
    { at: 1, pos: [-9, 7, 18], look: [0, 0, 0] },
  ],
  2: [
    { at: 0, pos: [0, 21, 27], look: [0, 0, 0] },
    { at: 0.5, pos: [9, 7.5, 13], look: [0, 0, 0] },
    { at: 1, pos: [1, 3.2, 6.5], look: [0, 0, 0] },
  ],
  3: [
    { at: 0, pos: [0, 1, 11], look: [0, 0, -6] },
    { at: 0.5, pos: [2.4, 1.6, 4], look: [0, 0.2, -8] },
    { at: 1, pos: [-2.5, -0.8, 0], look: [1, 0, -10] },
  ],
  4: [
    { at: 0, pos: [0, 2.6, 14], look: [0, 0, 0] },
    { at: 0.5, pos: [1.8, 1.6, 11], look: [0, 0, 0] },
    { at: 1, pos: [0, 1.1, 9], look: [0, 0, 0] },
  ],
  5: [
    { at: 0, pos: [0, 3, 20], look: [0, 0, -10] },
    { at: 0.5, pos: [0.5, 1.5, 11], look: [0, 0, -12] },
    { at: 1, pos: [0, 0.6, 4], look: [0, 0, -14] },
  ],
};

const INTRO_POS = new THREE.Vector3(0, 0.1, 9);
const INTRO_LOOK = new THREE.Vector3(-1, 0.4, -40);

export function CameraRig() {
  const { camera } = useThree();
  const chapter = useCosmos((s) => s.chapter);
  const explorer = useCosmos((s) => s.explorer);
  const introDone = useCosmos((s) => s.introDone);
  const reduced = useCosmos((s) => s.reduced);
  const look = useRef(new THREE.Vector3(0, 0, 0));
  const target = useRef(new THREE.Vector3());

  useEffect(() => {
    look.current.set(0, 0, 0);
  }, []);

  useFrame((_, delta) => {
    const d = Math.min(delta, 0.05);

    if (!introDone) {
      target.current.copy(INTRO_POS);
      if (!reduced) {
        const t = performance.now() / 1000;
        target.current.x += Math.sin(t * 0.08) * 0.4;
        target.current.y += Math.cos(t * 0.06) * 0.2;
      }
      camera.position.lerp(target.current, 1 - Math.pow(0.15, d));
      look.current.lerp(INTRO_LOOK, 1 - Math.pow(0.15, d));
      camera.lookAt(look.current);
      return;
    }

    if (explorer && chapter === 1) return; // OrbitControls owns the camera.

    const keys = KEYS[chapter] ?? KEYS[0];
    const local = clamp(scrollState.local);
    const a = keys[0];
    const b = keys[1];
    const c = keys[2];
    const u = easeInOutCubic(local);
    const pos = new THREE.Vector3();
    const at = new THREE.Vector3();
    if (u < 0.5) {
      const k = u / 0.5;
      pos.fromArray(a.pos).lerp(new THREE.Vector3(...b.pos), k);
      at.fromArray(a.look).lerp(new THREE.Vector3(...b.look), k);
    } else {
      const k = (u - 0.5) / 0.5;
      pos.fromArray(b.pos).lerp(new THREE.Vector3(...c.pos), k);
      at.fromArray(b.look).lerp(new THREE.Vector3(...c.look), k);
    }

    if (!reduced) {
      const t = performance.now() / 1000;
      pos.x += Math.sin(t * 0.17) * 0.06;
      pos.y += Math.cos(t * 0.13) * 0.05;
    }

    // Damping is frame-rate independent.
    camera.position.lerp(pos, 1 - Math.pow(0.0025, d));
    look.current.lerp(at, 1 - Math.pow(0.004, d));
    camera.lookAt(look.current);
  });

  return null;
}
