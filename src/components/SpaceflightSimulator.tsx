import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { useCosmos } from '../store';
import { dprFor } from '../lib/quality';
import { SHIPS, type ShipClass, type FlightMode } from '../simulator/physics';
import { DESTINATIONS } from '../simulator/destinations';
import { MISSION_DEFS, loadMissions, saveMissions } from '../simulator/missions';
import { audio } from '../lib/audio';

const SpaceflightScene = lazy(() => import('../three/SpaceflightScene').then((m) => ({ default: m.SpaceflightScene })));

type HudState = {
  velocity: number;
  throttle: number;
  boost: boolean;
  flightMode: FlightMode;
  heading: number;
  nearest: string;
  dest: string | null;
  distToDest: number;
  cameraMode: string;
  autopilotStage: string;
  assisting: boolean;
  fps: number;
  warp: string;
  docked: boolean;
};

const CAMERA_MODES = ['chase', 'firstperson', 'cinematic', 'freelook'] as const;

export function SpaceflightSimulator() {
  const setSimulatorOpen = useCosmos((s) => s.setSimulatorOpen);
  const setExplorationOpen = useCosmos((s) => s.setExplorationOpen);
  const setLandingBody = useCosmos((s) => s.setLandingBody);
  const quality = useCosmos((s) => s.quality);
  const reduced = useCosmos((s) => s.reduced);

  const [phase, setPhase] = useState<'select' | 'flight'>('select');
  const [shipClass, setShipClass] = useState<ShipClass>('pathfinder');
  const [flightMode, setFlightMode] = useState<FlightMode>('assisted');
  const [cameraMode, setCameraMode] = useState<(typeof CAMERA_MODES)[number]>('chase');
  const [paused, setPaused] = useState(false);
  const [selectedDest, setSelectedDest] = useState<string | null>(null);
  const [autopilot, setAutopilot] = useState(false);
  const [missions, setMissions] = useState<Record<string, boolean>>(() => loadMissions());
  const [hud, setHud] = useState<HudState>({
    velocity: 0,
    throttle: 0,
    boost: false,
    flightMode: 'assisted',
    heading: 0,
    nearest: '—',
    dest: null,
    distToDest: 0,
    cameraMode: 'chase',
    autopilotStage: 'idle',
    assisting: true,
    fps: 0,
    warp: 'idle',
    docked: false,
  });
  const [showMap, setShowMap] = useState(false);
  const [sensitivity, setSensitivity] = useState(1);
  const [confirmHome, setConfirmHome] = useState(false);
  const [homeNonce, setHomeNonce] = useState(0);

  const hudRef = useRef(hud);
  hudRef.current = hud;

  // Throttled HUD updates from scene via ref
  const hudIncoming = useRef<HudState | null>(null);
  useEffect(() => {
    const id = window.setInterval(() => {
      if (hudIncoming.current) {
        setHud(hudIncoming.current);
        hudIncoming.current = null;
      }
    }, 100);
    return () => window.clearInterval(id);
  }, []);

  const completeMission = (id: string) => {
    setMissions((prev) => {
      if (prev[id]) return prev;
      const next = { ...prev, [id]: true };
      saveMissions(next);
      audio.blip(880);
      return next;
    });
  };

  const exit = () => {
    setSimulatorOpen(false);
  };

  const exploreSurface = () => {
    const map: Record<string, string> = { moon: 'moon', mars: 'mars', mercury: 'mercury' };
    const body = (selectedDest && map[selectedDest]) || 'moon';
    setLandingBody(body);
    setExplorationOpen(true);
    setSimulatorOpen(false);
  };

  if (phase === 'select') {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-void p-4">
        <div className="panel w-full max-w-3xl p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="mono text-[0.5rem] text-ion">Spaceflight Simulator</p>
              <h2 className="mt-1 font-display text-[1.2rem] tracking-[0.16em] text-white uppercase">Select spacecraft</h2>
            </div>
            <button type="button" onClick={exit} className="grid size-8 place-items-center rounded-full border border-white/15 text-dust hover:text-white">✕</button>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {(Object.keys(SHIPS) as ShipClass[]).map((k) => {
              const s = SHIPS[k];
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setShipClass(k)}
                  className={`rounded-[6px] border p-4 text-left transition-colors ${shipClass === k ? 'border-ion bg-ion/10' : 'border-white/10 hover:border-white/30'}`}
                >
                  <p className="font-display text-[0.8rem] tracking-[0.14em] text-white uppercase">{s.name}</p>
                  <p className="mono mt-2 text-[0.5rem] text-dust/70">Accel {s.accel} · Max {s.maxSpeed} · Turn {s.turnRate}</p>
                  <p className="mt-2 text-[0.72rem] text-haze/80">
                    {k === 'pathfinder' && 'Balanced exploration craft for beginners.'}
                    {k === 'velocity' && 'Fast, boost-heavy scout.'}
                    {k === 'titan' && 'Heavy, stable deep-space craft.'}
                  </p>
                </button>
              );
            })}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="mono text-[0.5rem] text-dust/60">Flight mode</span>
              {(['assisted', 'newtonian'] as FlightMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setFlightMode(m)}
                  className={`rounded-[3px] px-3 py-1.5 font-mono text-[0.5rem] uppercase ${flightMode === m ? 'bg-ion text-void' : 'text-dust hover:bg-white/10'}`}
                >
                  {m}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2">
              <span className="mono text-[0.5rem] text-dust/60">Mouse sensitivity</span>
              <input type="range" min={0.4} max={2} step={0.1} value={sensitivity} onChange={(e) => setSensitivity(Number(e.target.value))} className="accent-ion" />
            </label>
          </div>
          <p className="mono mt-4 text-[0.45rem] leading-relaxed text-dust/50">
            Assisted: auto-stabilization and braking. Newtonian: persistent momentum, thruster-based. Simplified educational physics. Audio muted initially.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={exit} className="rounded-full border border-white/15 px-4 py-2 font-mono text-[0.55rem] uppercase text-dust hover:text-white">Cancel</button>
            <button type="button" onClick={() => setPhase('flight')} className="rounded-full bg-ion px-4 py-2 font-mono text-[0.55rem] uppercase text-void">Launch</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[60] bg-black">
      <Canvas
        dpr={dprFor(quality)}
        camera={{ fov: 60, near: 0.05, far: 500, position: [0, 2, 10] }}
        gl={{ antialias: quality !== 'low', powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.1;
        }}
      >
        <color attach="background" args={['#02030a']} />
        <Suspense fallback={null}>
          <SpaceflightScene
            quality={quality}
            reduced={reduced}
            shipClass={shipClass}
            flightMode={flightMode}
            cameraMode={cameraMode}
            setCameraMode={setCameraMode}
            paused={paused}
            setPaused={setPaused}
            selectedDest={selectedDest}
            setSelectedDest={setSelectedDest}
            autopilot={autopilot}
            setAutopilot={setAutopilot}
            showMap={showMap}
            setShowMap={setShowMap}
            sensitivity={sensitivity}
            confirmHome={confirmHome}
            setConfirmHome={setConfirmHome}
            homeNonce={homeNonce}
            setHomeNonce={setHomeNonce}
            onHud={(h) => { hudIncoming.current = h; }}
            onMission={completeMission}
            onExit={exit}
          />
        </Suspense>
      </Canvas>

      {/* HUD overlay */}
      <div className="pointer-events-none fixed inset-0 z-[61]">
        {/* Top bar */}
        <div className="flex items-start justify-between p-3 sm:p-4">
          <div className="pointer-events-auto flex items-center gap-2">
            <button type="button" onClick={() => setPaused((p) => !p)} className="rounded-full border border-white/15 bg-void/60 px-3 py-1.5 font-mono text-[0.5rem] uppercase text-haze hover:text-white">
              {paused ? 'Resume' : 'Pause'}
            </button>
            <button type="button" onClick={() => { setConfirmHome(true); }} className="rounded-full border border-white/15 bg-void/60 px-3 py-1.5 font-mono text-[0.5rem] uppercase text-haze hover:text-white">Home</button>
            <button type="button" onClick={exit} className="rounded-full border border-white/15 bg-void/60 px-3 py-1.5 font-mono text-[0.5rem] uppercase text-dust hover:text-white">Exit</button>
          </div>
          <div className="pointer-events-auto rounded-[6px] border border-white/10 bg-void/60 px-3 py-2 backdrop-blur-sm">
            <p className="mono text-[0.45rem] text-dust/60">FPS {Math.round(hud.fps)} · {quality}</p>
            <p className="mono text-[0.45rem] text-dust/60">{hud.warp !== 'idle' ? `Warp: ${hud.warp}` : hud.docked ? 'Docked' : ''}</p>
          </div>
        </div>

        {/* Left telemetry */}
        <div className="absolute left-3 top-16 w-[13rem] rounded-[6px] border border-white/10 bg-void/60 p-3 backdrop-blur-sm sm:left-4">
          <p className="mono text-[0.45rem] text-ion">Telemetry</p>
          <div className="mt-2 grid grid-cols-2 gap-1 font-mono text-[0.5rem] text-haze/80">
            <span>Speed</span><span className="text-right tabular">{hud.velocity.toFixed(1)} u/s</span>
            <span>Throttle</span><span className="text-right tabular">{Math.round(hud.throttle * 100)}%</span>
            <span>Boost</span><span className="text-right tabular">{hud.boost ? 'ON' : 'off'}</span>
            <span>Mode</span><span className="text-right tabular">{hud.flightMode}</span>
            <span>Heading</span><span className="text-right tabular">{hud.heading.toFixed(0)}°</span>
            <span>Camera</span><span className="text-right tabular">{hud.cameraMode}</span>
            <span>Assist</span><span className="text-right tabular">{hud.assisting ? 'on' : 'off'}</span>
          </div>
          <p className="mono mt-2 text-[0.45rem] text-dust/60">Nearest: {hud.nearest}</p>
          {hud.dest && (
            <p className="mono text-[0.45rem] text-dust/60">Dest: {hud.dest} · {hud.distToDest.toFixed(1)} u</p>
          )}
          {hud.autopilotStage !== 'idle' && (
            <p className="mono text-[0.45rem] text-ion">Autopilot: {hud.autopilotStage}</p>
          )}
        </div>

        {/* Bottom controls hint */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-[6px] border border-white/10 bg-void/60 px-3 py-2 backdrop-blur-sm">
          <p className="mono text-[0.45rem] text-dust/60">W/S thrust · A/D yaw · Q/E roll · Space/Ctrl vertical · Shift boost · X brake · C camera · M map · H home · Esc pause</p>
        </div>

        {/* Right: destination panel */}
        <div className="absolute right-3 top-16 w-[12rem] rounded-[6px] border border-white/10 bg-void/60 p-3 backdrop-blur-sm sm:right-4">
          <p className="mono text-[0.45rem] text-ion">Navigation</p>
          <button type="button" onClick={() => setShowMap((v) => !v)} className="pointer-events-auto mt-2 w-full rounded-[3px] border border-white/10 px-2 py-1 font-mono text-[0.5rem] uppercase text-haze hover:text-white">
            {showMap ? 'Hide map' : 'Open map (M)'}
          </button>
                    <button type="button" onClick={exploreSurface} className="pointer-events-auto mt-1 w-full rounded-[3px] border border-white/10 px-2 py-1 font-mono text-[0.5rem] uppercase text-haze hover:text-white">
            Explore surface
          </button>
          <button type="button" onClick={() => setAutopilot((v) => !v)}
            className="pointer-events-auto mt-1 w-full rounded-[3px] border border-white/10 px-2 py-1 font-mono text-[0.5rem] uppercase text-haze hover:text-white"
          >
            {autopilot ? 'Cancel autopilot' : 'Autopilot to dest'}
          </button>
          <div className="mt-2 max-h-[40vh] overflow-y-auto">
            {(showMap ? DESTINATIONS : DESTINATIONS.slice(0, 6)).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => { setSelectedDest(d.id); setAutopilot(false); }}
                className={`pointer-events-auto block w-full rounded-[3px] px-2 py-1 text-left font-mono text-[0.45rem] ${selectedDest === d.id ? 'bg-ion/20 text-ion' : 'text-dust/70 hover:text-white'}`}
              >
                {d.name}
              </button>
            ))}
          </div>
        </div>

        {/* Map overlay */}
        {showMap && (
          <div className="pointer-events-auto absolute inset-0 z-[62] flex items-center justify-center bg-void/70">
            <div className="panel w-[min(90vw,32rem)] p-5">
              <div className="flex items-center justify-between">
                <p className="mono text-[0.5rem] text-ion">Star map</p>
                <button type="button" onClick={() => setShowMap(false)} className="text-dust hover:text-white">✕</button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-1 sm:grid-cols-3">
                {DESTINATIONS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => { setSelectedDest(d.id); setShowMap(false); setAutopilot(false); }}
                    className={`rounded-[3px] border px-2 py-2 text-left text-[0.65rem] ${selectedDest === d.id ? 'border-ion text-ion' : 'border-white/10 text-haze hover:text-white'}`}
                  >
                    <span className="block font-display text-[0.6rem] uppercase">{d.name}</span>
                    <span className="mono text-[0.4rem] text-dust/60">{d.info.slice(0, 40)}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Missions */}
        <div className="absolute bottom-3 right-3 w-[12rem] rounded-[6px] border border-white/10 bg-void/60 p-3 backdrop-blur-sm">
          <p className="mono text-[0.45rem] text-ion">Missions</p>
          <ul className="mt-1 space-y-0.5">
            {MISSION_DEFS.map((m) => (
              <li key={m.id} className={`mono text-[0.4rem] ${missions[m.id] ? 'text-ion line-through' : 'text-dust/60'}`}>
                {m.title}
              </li>
            ))}
          </ul>
        </div>

        {/* Home confirm */}
        {confirmHome && (
          <div className="pointer-events-auto absolute inset-0 z-[63] flex items-center justify-center bg-void/70">
            <div className="panel p-5">
              <p className="font-display text-[0.8rem] text-white uppercase">Return to start?</p>
              <p className="mono mt-2 text-[0.45rem] text-dust/60">This resets your position.</p>
              <div className="mt-4 flex justify-end gap-2">
                <button type="button" onClick={() => setConfirmHome(false)} className="rounded-full border border-white/15 px-3 py-1.5 font-mono text-[0.5rem] uppercase text-dust">Cancel</button>
                <button type="button" onClick={() => { setHomeNonce((n) => n + 1); setConfirmHome(false); }} className="rounded-full bg-ion px-3 py-1.5 font-mono text-[0.5rem] uppercase text-void">Confirm</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
