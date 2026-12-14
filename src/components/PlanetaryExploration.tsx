import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { useCosmos } from '../store';
import { dprFor, QUALITY_LABEL, SURFACE_QUALITIES, type Quality } from '../lib/quality';
import { BODY_LIST, bodyConfig, type PlanetBody } from '../exploration/planets';
import {
  addJournalEntry,
  bodyMissionDefs,
  loadJournal,
  loadMissions,
  saveMissions,
  type JournalEntry,
} from '../exploration/missions';
import { analyzeSample, readingsFor, type SampleAnalysis } from '../exploration/scanner';
import type { Landmark } from '../exploration/terrain';
import { audio } from '../lib/audio';
import { useIsMobile } from '../hooks/useEnvironment';

const PlanetaryScene = lazy(() => import('../three/PlanetaryScene').then((m) => ({ default: m.PlanetaryScene })));

type HudState = any;

export function PlanetaryExploration() {
  const setExplorationOpen = useCosmos((s) => s.setExplorationOpen);
  const setSimulatorOpen = useCosmos((s) => s.setSimulatorOpen);
  const landingBody = useCosmos((s) => s.landingBody);
  const setLandingBody = useCosmos((s) => s.setLandingBody);
  const quality = useCosmos((s) => s.quality);
  const setQuality = useCosmos((s) => s.setQuality);
  const muted = useCosmos((s) => s.muted);
  const setMuted = useCosmos((s) => s.setMuted);
  const reduced = useCosmos((s) => s.reduced);
  const mobile = useIsMobile();

  const [body, setBody] = useState<PlanetBody>(() => (landingBody as PlanetBody) || 'moon');
  const [phase, setPhase] = useState<'select' | 'landing' | 'explore'>(() => (landingBody ? 'landing' : 'select'));
  const [missions, setMissions] = useState<Record<string, boolean>>(() => loadMissions());
  const [samples, setSamples] = useState<{ id: string; name: string; material: string }[]>([]);
  const [journal, setJournal] = useState<JournalEntry[]>(() => loadJournal());
  const [hud, setHud] = useState<HudState | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [showJournal, setShowJournal] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [confirmReturn, setConfirmReturn] = useState(false);
  const [dprScale, setDprScale] = useState(() => (quality === 'low' ? 0.85 : 1));
  const [selectedSample, setSelectedSample] = useState<SampleAnalysis | null>(null);

  const hudIncoming = useRef<HudState | null>(null);
  const lowFps = useRef(0);
  const highFps = useRef(0);
  const lastQuality = useRef(quality);

  useEffect(() => {
    if (lastQuality.current !== quality) {
      lastQuality.current = quality;
      setDprScale(1);
    }
  }, [quality]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (hudIncoming.current) {
        const h = hudIncoming.current;
        setHud(h);
        hudIncoming.current = null;
        // Adaptive resolution: only lower the internal render scale, never the UI.
        if (typeof h.fps === 'number' && h.fps > 0) {
          if (h.fps < 28) {
            lowFps.current += 1;
            highFps.current = 0;
            if (lowFps.current >= 4) {
              lowFps.current = 0;
              setDprScale((s) => Math.max(0.6, Math.round((s - 0.1) * 10) / 10));
            }
          } else if (h.fps > 55) {
            highFps.current += 1;
            lowFps.current = 0;
            if (highFps.current >= 10) {
              highFps.current = 0;
              setDprScale((s) => Math.min(1, Math.round((s + 0.05) * 100) / 100));
            }
          } else {
            lowFps.current = 0;
            highFps.current = 0;
          }
        }
      }
    }, 90);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    if (landingBody) setLandingBody(null);
  }, [landingBody, setLandingBody]);

  // Ambient audio follows the body. Muted stays muted until the user opts in.
  useEffect(() => {
    if (phase !== 'explore' && phase !== 'landing') return;
    if (!muted) {
      void audio.start();
      audio.setAmbientWind(bodyConfig(body).hasAtmosphere, bodyConfig(body).id === 'titan' ? 0.55 : 0.3);
    }
    return () => audio.setAmbientWind(false);
  }, [body, phase, muted]);

  const completeMission = (id: string) => {
    setMissions((prev) => {
      if (prev[id]) return prev;
      const next = { ...prev, [id]: true };
      saveMissions(next);
      audio.blip(880);
      return next;
    });
  };

  const collectSample = (s: { id: string; name: string; material: string }) => {
    setSamples((prev) => [...prev, s]);
    setSelectedSample(analyzeSample(body, s.material));
    setJournal((prev) =>
      addJournalEntry(prev, {
        id: `sample:${body}:${s.id}`,
        body,
        title: s.name,
        detail: `${s.material}: ${analyzeSample(body, s.material).composition}. ${analyzeSample(body, s.material).significance}`,
        kind: 'sample',
        at: Date.now(),
      }),
    );
    audio.blip(660);
  };

  const discoverLandmark = (l: Landmark) => {
    setJournal((prev) =>
      addJournalEntry(prev, {
        id: `landmark:${body}:${l.id}`,
        body,
        title: l.name,
        detail: `${l.kind.toUpperCase()} — ${l.note}`,
        kind: 'landmark',
        at: Date.now(),
      }),
    );
    audio.scanner();
  };

  const exit = () => {
    audio.setRoverEngine(false);
    setExplorationOpen(false);
  };

  const pressKey = (key: string, down: boolean) => {
    const ev = new KeyboardEvent(down ? 'keydown' : 'keyup', { key, bubbles: true });
    window.dispatchEvent(ev);
  };

  const toggleAudio = () => {
    if (muted) {
      void audio.start().then(() => {
        setMuted(false);
        audio.blip(720);
      });
    } else {
      setMuted(true);
    }
  };

  const missionsForBody = useMemo(() => bodyMissionDefs(body), [body]);
  const doneCount = missionsForBody.filter((m) => missions[m.id]).length;
  const cfg = bodyConfig(body);
  const readings = readingsFor(body, cfg.gravity);

  if (phase === 'select') {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-void p-4 overflow-y-auto">
        <div className="panel w-full max-w-4xl p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="mono text-[0.5rem] text-ion">Planetary Exploration · V1.4.1</p>
              <h2 className="mt-1 font-display text-[1.2rem] tracking-[0.16em] text-white uppercase">Select destination</h2>
              <p className="mono mt-2 text-[0.45rem] text-dust/60">
                Scientifically inspired simulations, not exact geographical reconstructions. Audio starts muted.
              </p>
            </div>
            <button
              type="button"
              onClick={exit}
              aria-label="Close planetary exploration"
              className="grid size-8 place-items-center rounded-full border border-white/15 text-dust hover:text-white"
            >
              ✕
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="mono text-[0.45rem] text-dust/60">Graphics</span>
            {SURFACE_QUALITIES.map((q: Quality) => (
              <button
                key={q}
                type="button"
                onClick={() => setQuality(q)}
                aria-pressed={quality === q}
                className={`rounded-full px-2.5 py-1 font-mono text-[0.45rem] uppercase ${
                  quality === q ? 'bg-ion text-void' : 'border border-white/15 text-dust hover:text-white'
                }`}
              >
                {QUALITY_LABEL[q]}
              </button>
            ))}
            <button
              type="button"
              onClick={toggleAudio}
              className="ml-auto rounded-full border border-white/15 px-2.5 py-1 font-mono text-[0.45rem] uppercase text-dust hover:text-white"
            >
              Sound {muted ? 'off' : 'on'}
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {BODY_LIST.map((b) => {
              const c = bodyConfig(b);
              return (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBody(b)}
                  aria-pressed={body === b}
                  className={`rounded-[6px] border p-4 text-left transition-colors ${
                    body === b ? 'border-ion bg-ion/10' : 'border-white/10 hover:border-white/30'
                  }`}
                >
                  <p className="font-display text-[0.8rem] tracking-[0.14em] text-white uppercase">{c.name}</p>
                  <p className="mono mt-2 text-[0.45rem] text-dust/70">
                    Gravity {c.gravity} m/s² · {c.hasAtmosphere ? 'Atmosphere' : 'Airless'}
                  </p>
                  <p className="mt-2 text-[0.7rem] text-haze/80">{c.description}</p>
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2">
              <span className="mono text-[0.5rem] text-dust/60">Entry</span>
              <button
                type="button"
                onClick={() => {
                  if (!muted) void audio.start();
                  setPhase('landing');
                }}
                className="rounded-full bg-ion px-4 py-2 font-mono text-[0.55rem] uppercase text-void"
              >
                Begin descent
              </button>
            </label>
            <button
              type="button"
              onClick={() => setPhase('explore')}
              className="rounded-full border border-white/15 px-4 py-2 font-mono text-[0.5rem] uppercase text-dust hover:text-white"
            >
              Skip to surface
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[60] bg-black">
      <Canvas
        dpr={dprFor(quality) * dprScale}
        frameloop={hidden ? 'never' : 'always'}
        camera={{ fov: 70, near: 0.1, far: 500, position: [0, 8, 12] }}
        gl={{ antialias: quality !== 'low', powerPreference: 'high-performance', stencil: false }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          gl.shadowMap.enabled = quality === 'high' || quality === 'ultra';
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
        }}
      >
        <Suspense fallback={null}>
          <PlanetaryScene
            quality={quality}
            reduced={reduced}
            body={body}
            landing={phase === 'landing'}
            paused={paused || hidden}
            onLandingDone={() => setPhase('explore')}
            onHud={(h) => {
              hudIncoming.current = h;
            }}
            onMission={completeMission}
            onCollect={collectSample}
            onDiscover={discoverLandmark}
          />
        </Suspense>
      </Canvas>

      {/* Selective colour grade and vignette. Kept subtle so the surface stays readable. */}
      <div
        className="pointer-events-none fixed inset-0 z-[61]"
        style={{
          background:
            body === 'mars'
              ? 'radial-gradient(ellipse at 50% 45%, rgba(210,120,70,0.05), rgba(20,8,4,0.28) 100%)'
              : body === 'titan'
                ? 'radial-gradient(ellipse at 50% 45%, rgba(210,160,100,0.08), rgba(30,20,8,0.30) 100%)'
                : body === 'europa'
                  ? 'radial-gradient(ellipse at 50% 45%, rgba(160,200,255,0.05), rgba(4,10,20,0.32) 100%)'
                  : 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0), rgba(0,0,0,0.30) 100%)',
        }}
      />

      <div className="pointer-events-none fixed inset-0 z-[61]">
        <div className="flex items-start justify-between p-3 sm:p-4">
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="rounded-full border border-white/15 bg-void/60 px-3 py-1.5 font-mono text-[0.5rem] uppercase text-haze hover:text-white"
            >
              {paused ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              onClick={() => setShowMap((v) => !v)}
              className="rounded-full border border-white/15 bg-void/60 px-3 py-1.5 font-mono text-[0.5rem] uppercase text-haze hover:text-white"
            >
              {showMap ? 'Hide map' : 'Map'}
            </button>
            <button
              type="button"
              onClick={() => setShowScanner((v) => !v)}
              className="rounded-full border border-white/15 bg-void/60 px-3 py-1.5 font-mono text-[0.5rem] uppercase text-haze hover:text-white"
            >
              Scanner
            </button>
            <button
              type="button"
              onClick={() => setShowJournal((v) => !v)}
              className="rounded-full border border-white/15 bg-void/60 px-3 py-1.5 font-mono text-[0.5rem] uppercase text-haze hover:text-white"
            >
              Journal
            </button>
            <button
              type="button"
              onClick={toggleAudio}
              className="rounded-full border border-white/15 bg-void/60 px-3 py-1.5 font-mono text-[0.5rem] uppercase text-dust hover:text-white"
            >
              Sound {muted ? 'off' : 'on'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmReturn(true)}
              className="rounded-full border border-white/15 bg-void/60 px-3 py-1.5 font-mono text-[0.5rem] uppercase text-dust hover:text-white"
            >
              Return
            </button>
            <button
              type="button"
              onClick={exit}
              className="rounded-full border border-white/15 bg-void/60 px-3 py-1.5 font-mono text-[0.5rem] uppercase text-dust hover:text-white"
            >
              Exit
            </button>
            <button
              type="button"
              onClick={() => pressKey('c', true)}
              className="rounded-full border border-white/15 bg-void/60 px-3 py-1.5 font-mono text-[0.5rem] uppercase text-haze hover:text-white"
            >
              Camera
            </button>
            <button
              type="button"
              onClick={() => pressKey('f', true)}
              className="rounded-full border border-white/15 bg-void/60 px-3 py-1.5 font-mono text-[0.5rem] uppercase text-haze hover:text-white"
            >
              Flashlight
            </button>
            {hud && !hud.inRover && hud.roverDist < 5 && (
              <button
                type="button"
                onClick={() => pressKey('e', true)}
                className="rounded-full bg-ion px-3 py-1.5 font-mono text-[0.5rem] uppercase text-void"
              >
                Board rover
              </button>
            )}
            {hud && hud.inRover && (
              <button
                type="button"
                onClick={() => pressKey('e', true)}
                className="rounded-full border border-white/15 bg-void/60 px-3 py-1.5 font-mono text-[0.5rem] uppercase text-haze hover:text-white"
              >
                Exit rover
              </button>
            )}
          </div>
          <div className="pointer-events-auto rounded-[6px] border border-white/10 bg-void/60 px-3 py-2 backdrop-blur-sm">
            <p className="mono text-[0.45rem] text-dust/60">
              FPS {hud ? Math.round(hud.fps) : 0} · {QUALITY_LABEL[quality]} · scale {dprScale.toFixed(2)}
            </p>
            {hud && (
              <p className="mono text-[0.45rem] text-dust/60">
                {hud.bodyName} · g {hud.gravity} m/s²
              </p>
            )}
            <p className="mono text-[0.4rem] text-ion/70">Scientifically inspired simulation</p>
          </div>
        </div>

        {/* Landing overlay */}
        {phase === 'landing' && (
          <div className="absolute inset-0 z-[62] flex items-center justify-center pointer-events-auto">
            <div className="panel p-5 w-[min(90vw,24rem)]">
              <p className="mono text-[0.5rem] text-ion">Landing sequence</p>
              <p className="font-display text-[0.9rem] text-white uppercase mt-1">{cfg.name}</p>
              <p className="mono mt-2 text-[0.45rem] text-dust/60">
                {cfg.entryEffect === 'none'
                  ? 'No atmosphere. Retro-rockets only. Assisted landing.'
                  : cfg.entryEffect === 'plasma'
                    ? 'Atmospheric entry. Heat shield active. Assisted landing.'
                    : 'Atmospheric entry. Dust and haze. Assisted landing.'}
              </p>
              {hud?.landingT != null && (
                <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full bg-ion transition-[width] duration-150" style={{ width: `${Math.round(hud.landingT * 100)}%` }} />
                </div>
              )}
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setPhase('explore')}
                  className="rounded-full border border-white/15 px-3 py-1.5 font-mono text-[0.5rem] uppercase text-dust hover:text-white"
                >
                  Skip
                </button>
                <button
                  type="button"
                  onClick={() => setPhase('select')}
                  className="rounded-full border border-white/15 px-3 py-1.5 font-mono text-[0.5rem] uppercase text-dust hover:text-white"
                >
                  Abort
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Left telemetry */}
        <div className="absolute left-3 top-20 w-[13.5rem] rounded-[6px] border border-white/10 bg-void/60 p-3 backdrop-blur-sm sm:left-4">
          <p className="mono text-[0.45rem] text-ion">Telemetry</p>
          {hud && !hud.landing && (
            <div className="mt-2 grid grid-cols-2 gap-1 font-mono text-[0.5rem] text-haze/80">
              <span>Speed</span>
              <span className="text-right tabular">{hud.speed.toFixed(1)} m/s</span>
              <span>Gravity</span>
              <span className="text-right tabular">{hud.gravity} m/s²</span>
              <span>Heading</span>
              <span className="text-right tabular">{hud.heading.toFixed(0)}°</span>
              <span>Camera</span>
              <span className="text-right tabular">{hud.camMode}</span>
              <span>Flashlight</span>
              <span className="text-right tabular">{hud.flashlight ? 'ON' : 'off'}</span>
              <span>Samples</span>
              <span className="text-right tabular">{hud.samples}/{hud.totalSamples}</span>
              <span>Slope</span>
              <span className="text-right tabular">{Math.round((hud.slope ?? 0) * 100)}%</span>
            </div>
          )}
          {hud && !hud.landing && (
            <p className="mono mt-2 text-[0.45rem] text-dust/60">
              X {hud.coords[0].toFixed(1)} · Y {hud.coords[1].toFixed(1)} · Z {hud.coords[2].toFixed(1)}
            </p>
          )}
          {hud && !hud.landing && (
            <p className="mono text-[0.45rem] text-dust/60">Ship distance: {hud.distToShip.toFixed(1)} m</p>
          )}
          {hud && hud.scanTarget && (
            <p className="mono text-[0.45rem] text-ion">
              Scan: {hud.scanTarget} ({hud.nearestSampleDist?.toFixed(1)} m)
            </p>
          )}
          {hud && hud.nearestLandmark && <p className="mono text-[0.45rem] text-amber-300">Near {hud.nearestLandmark}</p>}
          {hud && hud.inRover && <p className="mono text-[0.45rem] text-ion">Rover: driving · L headlights</p>}
        </div>

        {/* Right: mission + environment */}
        <div className="absolute right-3 top-20 w-[13rem] rounded-[6px] border border-white/10 bg-void/60 p-3 backdrop-blur-sm sm:right-4">
          <div className="flex items-center justify-between">
            <p className="mono text-[0.45rem] text-ion">Missions</p>
            <p className="mono text-[0.4rem] text-dust/60">
              {doneCount}/{missionsForBody.length}
            </p>
          </div>
          <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-ion transition-[width] duration-200"
              style={{ width: `${Math.round((doneCount / missionsForBody.length) * 100)}%` }}
            />
          </div>
          <ul className="mt-2 space-y-0.5">
            {missionsForBody.map((m) => (
              <li key={m.id} className={`mono text-[0.4rem] ${missions[m.id] ? 'text-ion line-through' : 'text-dust/60'}`}>
                {m.title}
              </li>
            ))}
          </ul>
          <p className="mono mt-2 text-[0.4rem] text-dust/50">Collected: {samples.length}</p>
          <p className="mono mt-1 text-[0.4rem] text-dust/50">Journal: {journal.length}</p>
        </div>

        {/* Bottom controls hint */}
        <div className="absolute bottom-3 left-1/2 hidden -translate-x-1/2 rounded-[6px] border border-white/10 bg-void/60 px-3 py-2 backdrop-blur-sm sm:block">
          <p className="mono text-[0.45rem] text-dust/60">
            W/A/S/D move · Mouse look · Space jump · Shift sprint · E interact · C camera · F flashlight · L headlights · M map · R return · Esc release
          </p>
        </div>

        {/* Scanner / analysis */}
        {showScanner && (
          <div className="pointer-events-auto absolute right-3 bottom-3 w-[16rem] rounded-[6px] border border-white/10 bg-void/60 p-3 backdrop-blur-sm sm:right-4">
            <div className="flex items-center justify-between">
              <p className="mono text-[0.45rem] text-ion">Scanner analysis</p>
              <button type="button" aria-label="Close scanner" onClick={() => setShowScanner(false)} className="text-dust hover:text-white text-[0.6rem]">
                ✕
              </button>
            </div>
            <p className="mono mt-1 text-[0.4rem] text-dust/60">Interact (E) near a glowing sample to collect and analyse it.</p>
            <div className="mt-2 space-y-1">
              {readings.map((r) => (
                <div key={r.label} className="mono flex justify-between gap-2 text-[0.4rem] text-haze/80">
                  <span>{r.label}</span>
                  <span className="text-right text-ion/80">{r.value}</span>
                </div>
              ))}
            </div>
            {selectedSample && (
              <div className="mt-3 border-t border-white/10 pt-2">
                <p className="mono text-[0.42rem] text-white">{selectedSample.body} · {selectedSample.material}</p>
                <p className="mono mt-1 text-[0.4rem] text-dust/70">{selectedSample.composition}</p>
                <p className="mono mt-1 text-[0.4rem] text-haze/70">{selectedSample.significance}</p>
              </div>
            )}
            {samples.length > 0 && (
              <ul className="mt-2 max-h-[24vh] space-y-0.5 overflow-y-auto">
                {samples.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedSample(analyzeSample(body, s.material))}
                      className="mono w-full text-left text-[0.4rem] text-haze/80 hover:text-white"
                    >
                      {s.name} — {s.material}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {hud && hud.scanTarget && (
              <p className="mono mt-2 text-[0.4rem] text-ion">
                Target: {hud.scanTarget} at {hud.nearestSampleDist?.toFixed(1)} m
              </p>
            )}
          </div>
        )}

        {/* Journal */}
        {showJournal && (
          <div className="pointer-events-auto absolute inset-0 z-[62] flex items-center justify-center bg-void/70 p-4">
            <div className="panel max-h-[80vh] w-[min(92vw,34rem)] overflow-y-auto p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="mono text-[0.5rem] text-ion">Discovery journal</p>
                  <p className="mono mt-1 text-[0.4rem] text-dust/60">Persistent on this device. Educational notes describe simulated findings.</p>
                </div>
                <button type="button" aria-label="Close journal" onClick={() => setShowJournal(false)} className="text-dust hover:text-white">
                  ✕
                </button>
              </div>
              <p className="mt-3 rounded-[4px] border border-white/10 bg-white/[0.03] p-2 text-[0.65rem] text-haze/80">
                {cfg.fieldNote}
              </p>
              {journal.length === 0 ? (
                <p className="mono mt-4 text-[0.45rem] text-dust/50">No discoveries yet. Collect a sample or explore a landmark.</p>
              ) : (
                <ul className="mt-4 space-y-2">
                  {journal.map((e) => (
                    <li key={e.id} className="rounded-[4px] border border-white/10 p-2">
                      <p className="mono text-[0.42rem] text-ion">
                        {bodyConfig(e.body).name} · {e.kind}
                      </p>
                      <p className="text-[0.7rem] text-white">{e.title}</p>
                      <p className="mono mt-1 text-[0.42rem] text-dust/70">{e.detail}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* Map */}
        {showMap && hud && (
          <div className="pointer-events-auto absolute inset-0 z-[62] flex items-center justify-center bg-void/70">
            <div className="panel w-[min(90vw,30rem)] p-5">
              <div className="flex items-center justify-between">
                <p className="mono text-[0.5rem] text-ion">Local map · {cfg.name}</p>
                <button type="button" aria-label="Close map" onClick={() => setShowMap(false)} className="text-dust hover:text-white">
                  ✕
                </button>
              </div>
              <div className="relative mx-auto mt-3" style={{ width: 280, height: 280 }}>
                <div className="absolute inset-0 rounded-full border border-white/10" />
                <div className="absolute inset-0 rounded-full border border-white/[0.04]" style={{ transform: 'scale(0.66)' }} />
                <div className="absolute inset-0 rounded-full border border-white/[0.04]" style={{ transform: 'scale(0.33)' }} />
                <div
                  className="absolute size-2 rounded-full bg-ion"
                  style={{ left: 140 + hud.playerPos[0] * 1.2, top: 140 + hud.playerPos[2] * 1.2 }}
                  title="You"
                />
                <div
                  className="absolute size-2 rounded-full bg-white"
                  style={{ left: 140 + hud.shipPos[0] * 1.2, top: 140 + hud.shipPos[2] * 1.2 }}
                  title="Ship"
                />
                <div
                  className="absolute size-2 rounded-full bg-amber-400"
                  style={{ left: 140 + hud.roverPos[0] * 1.2, top: 140 + hud.roverPos[2] * 1.2 }}
                  title="Rover"
                />
                {hud.samplesPos.map((s: any) => (
                  <div
                    key={s.id}
                    className={`absolute size-1.5 rounded-full ${s.collected ? 'bg-gray-500' : 'bg-yellow-400'}`}
                    style={{ left: 140 + s.x * 1.2, top: 140 + s.z * 1.2 }}
                  />
                ))}
                {hud.waypoints.map((w: any) => (
                  <div
                    key={w.id}
                    className="absolute size-2 rounded-full border border-green-400"
                    style={{ left: 140 + w.x * 1.2, top: 140 + w.z * 1.2 }}
                  />
                ))}
              </div>
              <p className="mono mt-3 text-[0.4rem] text-dust/50">
                Ion = you · White = ship · Amber = rover · Yellow = sample · Green = waypoint
              </p>
            </div>
          </div>
        )}

        {/* Paused */}
        {paused && (
          <div className="pointer-events-auto absolute inset-0 z-[62] flex items-center justify-center bg-void/70">
            <div className="panel p-5">
              <p className="font-display text-[0.9rem] text-white uppercase">Paused</p>
              <p className="mono mt-1 text-[0.4rem] text-dust/60">Rendering is suspended while paused.</p>
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="mt-3 rounded-full bg-ion px-4 py-2 font-mono text-[0.5rem] uppercase text-void"
              >
                Resume
              </button>
            </div>
          </div>
        )}

        {/* Return confirm */}
        {confirmReturn && (
          <div className="pointer-events-auto absolute inset-0 z-[63] flex items-center justify-center bg-void/70">
            <div className="panel p-5">
              <p className="font-display text-[0.8rem] text-white uppercase">Return to spacecraft?</p>
              <p className="mono mt-2 text-[0.45rem] text-dust/60">You will board the lander and return to the simulator.</p>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReturn(false)}
                  className="rounded-full border border-white/15 px-3 py-1.5 font-mono text-[0.5rem] uppercase text-dust"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReturn(false);
                    audio.setRoverEngine(false);
                    setExplorationOpen(false);
                    setSimulatorOpen(true);
                  }}
                  className="rounded-full bg-ion px-3 py-1.5 font-mono text-[0.5rem] uppercase text-void"
                >
                  Return to simulator
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Mobile controls */}
        {mobile && (
          <div className="pointer-events-auto fixed bottom-4 left-4 right-4 z-[62] flex items-end justify-between">
            <div className="flex flex-col gap-2">
              <button
                onTouchStart={() => pressKey('w', true)}
                onTouchEnd={() => pressKey('w', false)}
                className="size-12 rounded-full border border-white/20 bg-void/60 text-white"
              >
                W
              </button>
              <div className="flex gap-2">
                <button
                  onTouchStart={() => pressKey('a', true)}
                  onTouchEnd={() => pressKey('a', false)}
                  className="size-12 rounded-full border border-white/20 bg-void/60 text-white"
                >
                  A
                </button>
                <button
                  onTouchStart={() => pressKey('s', true)}
                  onTouchEnd={() => pressKey('s', false)}
                  className="size-12 rounded-full border border-white/20 bg-void/60 text-white"
                >
                  S
                </button>
                <button
                  onTouchStart={() => pressKey('d', true)}
                  onTouchEnd={() => pressKey('d', false)}
                  className="size-12 rounded-full border border-white/20 bg-void/60 text-white"
                >
                  D
                </button>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="flex gap-2">
                <button aria-label="Mobile camera" onClick={() => pressKey('c', true)} className="size-11 rounded-full border border-white/20 bg-void/60 text-[0.55rem] text-white">
                  Cam
                </button>
                <button aria-label="Mobile flashlight" onClick={() => pressKey('f', true)} className="size-11 rounded-full border border-white/20 bg-void/60 text-[0.55rem] text-white">
                  Light
                </button>
                <button aria-label="Mobile headlights" onClick={() => pressKey('l', true)} className="size-11 rounded-full border border-white/20 bg-void/60 text-[0.55rem] text-white">
                  Lamp
                </button>
              </div>
              <button
                onTouchStart={() => pressKey(' ', true)}
                onTouchEnd={() => pressKey(' ', false)}
                className="size-12 rounded-full border border-white/20 bg-void/60 text-white"
              >
                Jump
              </button>
              <button
                onTouchStart={() => pressKey('e', true)}
                onTouchEnd={() => pressKey('e', false)}
                className="size-12 rounded-full border border-white/20 bg-void/60 text-white"
              >
                E
              </button>
              <button aria-label="Mobile map" onClick={() => setShowMap((v) => !v)} className="size-12 rounded-full border border-white/20 bg-void/60 text-white">
                Map
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
