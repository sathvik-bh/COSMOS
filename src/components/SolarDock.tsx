import { useState } from 'react';
import { ChevronDown, Orbit, Pause, Play, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { explorerCopy } from '../content';
import { planets } from '../data/planets';
import { goToChapter } from '../lib/scroll';
import { audio } from '../lib/audio';
import { useCosmos } from '../store';

/**
 * Solar simulation controls. It is mounted by the HUD whenever chapter 02 is
 * on screen, and collapsed to a pill on phones so the scene stays visible.
 */
export function SolarDock() {
  const paused = useCosmos((s) => s.paused);
  const togglePaused = useCosmos((s) => s.togglePaused);
  const speed = useCosmos((s) => s.speed);
  const setSpeed = useCosmos((s) => s.setSpeed);
  const orbits = useCosmos((s) => s.orbits);
  const toggleOrbits = useCosmos((s) => s.toggleOrbits);
  const relative = useCosmos((s) => s.relative);
  const toggleRelative = useCosmos((s) => s.toggleRelative);
  const explorer = useCosmos((s) => s.explorer);
  const setExplorer = useCosmos((s) => s.setExplorer);
  const selected = useCosmos((s) => s.selected);
  const select = useCosmos((s) => s.select);
  const infoOpen = useCosmos((s) => s.infoOpen);
  const setInfoOpen = useCosmos((s) => s.setInfoOpen);
  const resetCamera = useCosmos((s) => s.resetCamera);
  const [open, setOpen] = useState(false);
  const [compare, setCompare] = useState(false);

  const body = (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="mono text-[0.5rem] text-ion">{explorerCopy.kicker}</p>
          <p className="mt-1 font-display text-[0.8rem] leading-tight tracking-wide text-white uppercase">
            {paused ? explorerCopy.paused : explorerCopy.playing}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            togglePaused();
            audio.blip(420);
          }}
          title={paused ? 'Resume orbits' : 'Pause orbits'}
          aria-label={paused ? 'Resume orbits' : 'Pause orbits'}
          aria-pressed={paused}
          className="grid size-9 place-items-center rounded-full border border-white/20 text-white transition-colors hover:border-ion hover:text-ion"
        >
          {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
        </button>
      </div>

      <label className="block">
        <span className="flex items-center justify-between font-mono text-[0.55rem] tracking-[0.14em] text-dust uppercase">
          Speed <span className="text-white tabular">{speed.toFixed(1)}×</span>
        </span>
        <input
          type="range"
          min={0.1}
          max={3}
          step={0.1}
          value={speed}
          onChange={(e) => setSpeed(Number(e.target.value))}
          aria-label="Orbital speed"
          className="mt-2 h-1 w-full cursor-pointer accent-ion"
        />
      </label>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={toggleOrbits}
          title="Toggle orbit lines"
          aria-pressed={orbits}
          className={`rounded-[4px] px-2 py-2 font-mono text-[0.55rem] tracking-[0.1em] uppercase transition-colors ${
            orbits ? 'bg-white/10 text-white' : 'text-dust hover:text-white'
          }`}
        >
          <Orbit className="mr-1 inline size-3 align-[-2px]" /> {explorerCopy.orbits}
        </button>
        <button
          type="button"
          onClick={toggleRelative}
          title="Toggle artistic or relative scale"
          aria-pressed={relative}
          className={`rounded-[4px] px-2 py-2 font-mono text-[0.55rem] tracking-[0.1em] uppercase transition-colors ${
            relative ? 'bg-white/10 text-white' : 'text-dust hover:text-white'
          }`}
        >
          {relative ? 'Relative' : 'Artistic'}
        </button>
      </div>

      <div className="flex flex-wrap gap-1">
        {planets.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              select(p.id);
              setInfoOpen(true);
              if (!explorer) {
                setExplorer(true);
                goToChapter(1);
              }
            }}
            className={`rounded-[3px] px-1.5 py-1 font-mono text-[0.5rem] tracking-[0.08em] uppercase transition-colors ${
              selected === p.id ? 'bg-ion text-void' : 'text-dust hover:bg-white/10 hover:text-white'
            }`}
          >
            {p.name}
          </button>
        ))}
      </div>

      <div className="border-t border-white/10 pt-3">
        <button
          type="button"
          onClick={() => setCompare((v) => !v)}
          aria-expanded={compare}
          className="mono w-full rounded-[3px] px-2 py-1.5 text-left text-[0.5rem] text-dust transition-colors hover:text-white"
        >
          {compare ? 'Hide size comparison' : 'Compare planet sizes'}
        </button>
        {compare && (
          <div className="mt-2 flex items-end justify-between gap-0.5 border-t border-white/5 pt-3">
            {planets.map((p) => {
              const d = 5 + (p.diameterKm / 139820) * 36;
              return (
                <div key={p.id} className="flex flex-col items-center gap-1" title={`${p.name}: ${p.diameterKm.toLocaleString('en-US')} km`}>
                  <span
                    className="rounded-full bg-haze/70"
                    style={{ width: `${d}px`, height: `${d}px` }}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[0.4rem] text-dust/60">{p.name.slice(0, 3)}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex gap-2 border-t border-white/10 pt-3">
        <button
          type="button"
          onClick={() => {
            setExplorer(!explorer);
            if (!explorer) select(null);
            audio.blip(explorer ? 320 : 660);
          }}
          className={`flex-1 rounded-full px-3 py-2.5 font-mono text-[0.55rem] tracking-[0.14em] uppercase transition-colors ${
            explorer ? 'bg-ion text-void' : 'bg-white text-void hover:bg-ion'
          }`}
        >
          {explorer ? 'Exit free camera' : 'Free camera'}
        </button>
        <button
          type="button"
          onClick={() => {
            resetCamera();
            audio.blip(380);
          }}
          aria-label={explorerCopy.reset}
          title={explorerCopy.reset}
          className="grid size-9 shrink-0 place-items-center rounded-full border border-white/20 text-dust transition-colors hover:border-white/50 hover:text-white"
        >
          <RotateCcw className="size-3.5" />
        </button>
      </div>

      {explorer && (
        <p className="text-[0.68rem] leading-relaxed text-dust/60">
          Drag to orbit. Scroll or pinch to zoom. Select a world to fly to it.
        </p>
      )}
      {infoOpen && <span className="sr-only">Information panel is open.</span>}
    </div>
  );

  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-30 flex justify-end px-4 md:right-6 md:bottom-auto md:left-auto md:top-1/2 md:w-[16.5rem] md:-translate-y-1/2 md:px-0">
      <div className="pointer-events-auto w-full max-w-[17rem] md:w-full">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="panel flex w-full items-center justify-between px-3 py-2.5 text-left md:hidden"
        >
          <span className="mono flex items-center gap-2 text-[0.55rem] text-haze">
            <SlidersHorizontal className="size-3.5 text-ion" /> Solar controls
          </span>
          <ChevronDown className={`size-3.5 text-dust transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
        <div className={`panel mt-2 p-4 ${open ? 'block' : 'hidden'} md:mt-0 md:block`}>{body}</div>
      </div>
    </div>
  );
}
