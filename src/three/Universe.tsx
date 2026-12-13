import { Component, Suspense, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import * as THREE from 'three';
import { BUDGET, dprFor } from '../lib/quality';
import { useCosmos } from '../store';
import { Starfield } from './Starfield';
import { EarthScene } from './EarthScene';
import { SolarSystemScene } from './SolarSystemScene';
import { GalaxyScene } from './GalaxyScene';
import { NebulaScene } from './NebulaScene';
import { BlackHoleScene } from './BlackHoleScene';
import { FrontierScene } from './FrontierScene';
import { DistantGalaxy } from './DistantGalaxy';
import { CameraRig } from './CameraRig';

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function webglAvailable() {
  if (typeof window === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return false;
  }
}

function Scene({ chapter }: { chapter: number }) {
  const quality = useCosmos((s) => s.quality);
  const reduced = useCosmos((s) => s.reduced);
  const budget = BUDGET[quality];

  switch (chapter) {
    case 0:
      return <EarthScene reduced={reduced} />;
    case 1:
      return <SolarSystemScene quality={quality} reduced={reduced} />;
    case 2:
      return <GalaxyScene count={budget.galaxy} reduced={reduced} />;
    case 3:
      return <NebulaScene count={budget.nebula} reduced={reduced} />;
    case 4:
      return <BlackHoleScene reduced={reduced} />;
    default:
      return <FrontierScene reduced={reduced} />;
  }
}

function LoadingHint() {
  const active = useProgress((s) => s.active);
  const progress = useProgress((s) => s.progress);
  if (!active) return null;
  return (
    <div className="panel pointer-events-none fixed right-4 bottom-20 z-20 w-[9rem] px-3 py-2 sm:right-6">
      <p className="mono flex items-center justify-between text-[0.45rem] text-haze/80">
        Loading scene <span className="text-ion tabular">{Math.round(progress)}%</span>
      </p>
      <span className="mt-1.5 block h-px w-full bg-white/15">
        <span
          className="block h-px origin-left bg-ion transition-transform duration-200"
          style={{ transform: `scaleX(${Math.max(0.03, progress / 100)})` }}
        />
      </span>
    </div>
  );
}

function Fallback() {
  return (
    <div className="fixed inset-0 -z-10 bg-void">
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_10%,rgba(58,90,140,0.22),transparent_60%)]" />
      <div className="absolute inset-x-0 bottom-24 mx-auto max-w-md px-6 text-center">
        <p className="mono text-ion">Fallback view</p>
        <p className="mt-3 text-body text-haze/75">
          Your browser or device could not start WebGL. The journey still works as text: every chapter
          has its science below, plus the gravity sandbox and the scale explorer.
        </p>
      </div>
    </div>
  );
}

/**
 * One fixed WebGL stage behind the whole journey. Only the active chapter's
 * scene is mounted, so an 8-planet system and a black hole never run at once.
 */
export function Universe() {
  const chapter = useCosmos((s) => s.chapter);
  const introDone = useCosmos((s) => s.introDone);
  const quality = useCosmos((s) => s.quality);
  const journeyActive = useCosmos((s) => s.journeyActive);
  const reduced = useCosmos((s) => s.reduced);
  const stars = BUDGET[quality].stars;
  const ok = webglAvailable();

  if (!ok) return <Fallback />;

  return (
    <>
      <LoadingHint />
      <div className="pointer-events-auto fixed inset-0 z-0" aria-hidden="true">
        <SceneBoundary fallback={<Fallback />}>
          <Canvas
            dpr={dprFor(quality)}
            frameloop={journeyActive ? 'always' : 'demand'}
            camera={{ fov: 52, near: 0.05, far: 600, position: [0, 0.1, 9] }}
            gl={{ antialias: quality !== 'low', powerPreference: 'high-performance', alpha: false }}
            onCreated={({ gl }) => {
              gl.toneMapping = THREE.ACESFilmicToneMapping;
              gl.toneMappingExposure = 1.05;
              gl.setClearColor('#04060b');
            }}
          >
            <color attach="background" args={['#04060b']} />
            <Suspense fallback={null}>
              <Starfield count={Math.round(stars * 0.65)} radius={120} size={0.85} tintMode="neutral" />
              <Starfield count={Math.round(stars * 0.35)} radius={240} size={1.5} opacity={0.75} tintMode="cool" />
              {introDone ? <Scene chapter={chapter} /> : <DistantGalaxy reduced={reduced} />}
            </Suspense>
            <CameraRig />
          </Canvas>
        </SceneBoundary>
      </div>
    </>
  );
}
