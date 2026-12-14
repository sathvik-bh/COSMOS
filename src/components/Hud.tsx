import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  ChevronDown,
  Compass,
  Expand,
  House,
  Info,
  Maximize2,
  Minimize2,
  Orbit,
  Ruler,
  SlidersHorizontal,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { chapters } from '../content';
import { audio } from '../lib/audio';
import { QUALITY_LABEL, SURFACE_QUALITIES } from '../lib/quality';
import { goTo, goToChapter, scrollState } from '../lib/scroll';
import { useCosmos } from '../store';
import type { Quality } from '../lib/quality';

const SHORTCUTS: [string, string][] = [
  ['1 – 6', 'Jump to chapter'],
  ['E', 'Solar explorer'],
  ['G', 'Gravity sandbox'],
  ['U', 'Universe scale'],
  ['I', 'Information panel'],
  ['M', 'Mute audio'],
  ['F', 'Fullscreen'],
];

export function Hud() {
  const introDone = useCosmos((s) => s.introDone);
  const chapter = useCosmos((s) => s.chapter);
  const infoOpen = useCosmos((s) => s.infoOpen);
  const setInfoOpen = useCosmos((s) => s.setInfoOpen);
  const muted = useCosmos((s) => s.muted);
  const volume = useCosmos((s) => s.volume);
  const toggleMute = useCosmos((s) => s.toggleMute);
  const setMuted = useCosmos((s) => s.setMuted);
  const setVolume = useCosmos((s) => s.setVolume);
  const quality = useCosmos((s) => s.quality);
  const setQuality = useCosmos((s) => s.setQuality);
  const setExplorer = useCosmos((s) => s.setExplorer);
  const explorer = useCosmos((s) => s.explorer);
  const select = useCosmos((s) => s.select);
  const reduced = useCosmos((s) => s.reduced);
  const journeyActive = useCosmos((s) => s.journeyActive);
  const settings = useCosmos((s) => s.settingsOpen);
  const setSettings = useCosmos((s) => s.setSettingsOpen);
  const navOpen = useCosmos((s) => s.navOpen);
  const setNavOpen = useCosmos((s) => s.setNavOpen);

  const [full, setFull] = useState(false);
  const bar = useRef<HTMLSpanElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const chapterRef = useRef(chapter);

  // Progress is written by the ticker, never by React state.
  useEffect(() => {
    const tick = () => {
      const p = scrollState.progress;
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
      if (pct.current) pct.current.textContent = `${Math.round(p * 100)}%`;
    };
    gsap.ticker.add(tick);
    tick();
    return () => gsap.ticker.remove(tick);
  }, []);

  // Chapter hand-off: a brief warp, plus the sound of it.
  useEffect(() => {
    if (chapterRef.current === chapter) return;
    chapterRef.current = chapter;
    if (reduced || !flash.current) return;
    audio.whoosh();
    const tl = gsap.timeline();
    tl.fromTo(
      flash.current,
      { opacity: 0 },
      { opacity: 0.5, duration: 0.16, ease: 'power2.out' },
    ).to(flash.current, { opacity: 0, duration: 0.55, ease: 'power2.inOut' });
  }, [chapter, reduced]);

  useEffect(() => {
    const onFs = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => {});
  };

  const toggleAudio = () => {
    if (muted) {
      void audio.start().then(() => {
        setMuted(false);
        audio.setMuted(false);
        audio.setVolume(volume);
        audio.blip(620);
      });
    } else {
      toggleMute();
      audio.setMuted(true);
    }
  };

  const openExplorer = () => {
    setExplorer(true);
    select(null);
    goToChapter(1);
    setInfoOpen(false);
    audio.blip(660);
  };

  const go = (hash: string) => {
    setExplorer(false);
    setInfoOpen(false);
    goTo(hash);
    audio.blip(380);
  };

  const jump = (i: number) => {
    setExplorer(false);
    goToChapter(i);
    audio.blip(440 + i * 30);
  };

  // Keyboard navigation.
  useEffect(() => {
    if (!introDone) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key >= '1' && key <= '6') {
        jump(Number(key) - 1);
        return;
      }
      if (key === 'escape') {
        setInfoOpen(false);
        setSettings(false);
        setNavOpen(false);
        return;
      }
      if (key === 'e') openExplorer();
      if (key === 'g') go('#sandbox');
      if (key === 'u') go('#scale');
      if (key === 'i') setInfoOpen(!infoOpen);
      if (key === 'm') toggleAudio();
      if (key === 'f') toggleFullscreen();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [introDone, infoOpen, muted, volume]);

  if (!introDone) return null;

  const active = chapters[chapter] ?? chapters[0];

  return (
    <>
      <div
        ref={flash}
        aria-hidden="true"
        className="warp pointer-events-none fixed inset-0 z-20 opacity-0"
      />

      <header className="fixed inset-x-0 top-0 z-30">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-24 bg-[linear-gradient(to_bottom,rgba(4,6,11,0.92),rgba(4,6,11,0))]"
        />
        <div className="flex items-center justify-between gap-4 px-4 pt-4 sm:px-6 md:px-[3vw]">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setNavOpen(true)}
              aria-label="Open module navigation"
              aria-expanded={navOpen}
              title="Open module navigation"
              className="grid size-9 place-items-center rounded-full border border-white/10 text-haze/80 transition-colors hover:border-white/40 hover:text-white"
            >
              <Compass className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setExplorer(false);
                goTo(0);
              }}
              className="flex items-center gap-2.5 text-white"
              aria-label="COSMOS — back to the beginning"
              title="Return to the beginning"
            >
              <Orbit className="size-4 text-ion" />
              <span className="font-display text-[0.75rem] tracking-[0.34em] uppercase">Cosmos</span>
            </button>
          </div>

          <nav
            aria-label="Chapters"
            className={`hidden items-center gap-1 lg:flex ${journeyActive ? '' : 'lg:hidden'}`}
          >
            {chapters.map((c, i) => (
              <button
                key={c.id}
                type="button"
                onClick={() => jump(i)}
                aria-current={i === chapter ? 'true' : undefined}
                title={c.id === 'solar-system' ? 'Solar system' : c.id === 'milky-way' ? 'Milky Way' : c.id === 'nebulae' ? 'Nebulae' : c.id === 'black-holes' ? 'Event horizon' : c.id === 'frontier' ? 'Frontier' : 'Earth'}
                className={`group flex items-center gap-2 rounded-full px-3 py-1.5 font-mono text-[0.5rem] tracking-[0.14em] uppercase transition-colors ${
                  i === chapter ? 'bg-white/10 text-white' : 'text-haze/70 hover:text-white'
                }`}
              >
                <span className={i === chapter ? 'text-ion' : 'text-dust/40'}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                {c.id === 'solar-system' ? 'Solar' : c.id === 'milky-way' ? 'Galaxy' : c.id === 'nebulae' ? 'Nebulae' : c.id === 'black-holes' ? 'Horizon' : c.id === 'frontier' ? 'Frontier' : 'Earth'}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1.5">
            <span className="mono mr-1 text-[0.55rem] text-dust/60 lg:hidden">
              {String(chapter + 1).padStart(2, '0')}/06
            </span>
            <button
              type="button"
              onClick={() => setInfoOpen(!infoOpen)}
              aria-label="Open information panel"
              aria-expanded={infoOpen}
              className="grid size-9 place-items-center rounded-full border border-white/10 text-haze/80 transition-colors hover:border-white/40 hover:text-white"
            >
              <Info className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setSettings(!settings)}
              aria-label="Mission controls"
              aria-expanded={settings}
              className={`grid size-9 place-items-center rounded-full border transition-colors ${
                settings ? 'border-ion/60 text-white' : 'border-white/10 text-haze/80 hover:border-white/40 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="size-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Bottom telemetry + dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between gap-4 px-4 pb-4 sm:px-6 md:px-[3vw] md:pb-5">
        <div className={`w-[14rem] ${journeyActive ? 'hidden lg:block' : 'hidden'}`}>
          <p className="mono text-[0.5rem] text-dust/50">
            Chapter {String(chapter + 1).padStart(2, '0')} / 06
          </p>
          <p className="mt-1 truncate font-display text-[0.65rem] tracking-[0.14em] text-haze uppercase">
            {active.id === 'solar-system' ? 'Solar system' : active.id === 'milky-way' ? 'Milky Way' : active.id === 'black-holes' ? 'Event horizon' : active.id}
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <span className="relative h-px w-full bg-white/15">
              <span ref={bar} className="absolute inset-0 origin-left bg-ion" style={{ transform: 'scaleX(0)' }} />
            </span>
            <span ref={pct} className="mono text-[0.5rem] text-dust/60 tabular">
              0%
            </span>
          </div>
        </div>

        <div className="pointer-events-auto ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleAudio}
            aria-label={muted ? 'Turn audio on' : 'Mute audio'}
            aria-pressed={!muted}
            className="grid size-9 place-items-center rounded-full border border-white/10 bg-void/40 text-haze/80 backdrop-blur-sm transition-colors hover:border-white/40 hover:text-white"
          >
            {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={full ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="grid size-9 place-items-center rounded-full border border-white/10 bg-void/40 text-haze/80 backdrop-blur-sm transition-colors hover:border-white/40 hover:text-white"
          >
            {full ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setExplorer(false);
              goTo(0);
            }}
            aria-label="Return home"
            className="grid size-9 place-items-center rounded-full border border-white/10 bg-void/40 text-haze/80 backdrop-blur-sm transition-colors hover:border-white/40 hover:text-white"
          >
            <House className="size-4" />
          </button>
        </div>
      </div>

      {/* Settings sheet */}
      {settings && (
        <>
          <button
            type="button"
            aria-label="Close mission controls"
            onClick={() => setSettings(false)}
            className="fixed inset-0 z-30 bg-void/40"
          />
          <div className="panel fixed top-16 right-4 z-40 w-[min(88vw,20rem)] p-4 sm:right-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="mono text-[0.5rem] text-ion">Mission controls</p>
                <p className="mt-1 font-display text-[0.7rem] tracking-[0.16em] text-white uppercase">
                  Display · audio · jump
                </p>
              </div>
              <ChevronDown className="size-3.5 rotate-180 text-dust" />
            </div>

            <div className="mt-4">
              <p className="mono text-[0.5rem] text-dust/60">Graphics quality</p>
              <div className="mt-2 grid grid-cols-5 gap-1" role="group" aria-label="Graphics quality">
                {SURFACE_QUALITIES.map((q: Quality) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setQuality(q)}
                    aria-pressed={quality === q}
                    className={`rounded-[3px] px-1 py-1.5 font-mono text-[0.5rem] tracking-[0.08em] uppercase transition-colors ${
                      quality === q ? 'bg-ion text-void' : 'text-dust hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {QUALITY_LABEL[q]}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => useCosmos.getState().setQualityAuto(true)}
                  aria-pressed={useCosmos.getState().qualityAuto}
                  className={`rounded-[3px] px-1 py-1.5 font-mono text-[0.5rem] tracking-[0.08em] uppercase transition-colors ${
                    useCosmos.getState().qualityAuto
                      ? 'bg-white/10 text-white'
                      : 'text-dust hover:bg-white/10 hover:text-white'
                  }`}
                >
                  Auto
                </button>
              </div>
            </div>

            <label className="mt-4 block">
              <span className="mono flex items-center justify-between text-[0.5rem] text-dust/60">
                Volume <span className="text-haze/80 tabular">{Math.round(volume * 100)}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                aria-label="Ambient audio volume"
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setVolume(v);
                  audio.setVolume(v);
                }}
                className="mt-2 h-1 w-full cursor-pointer accent-ion"
              />
            </label>

            <div className="mt-4 grid gap-1 border-t border-white/10 pt-3">
              <button
                type="button"
                onClick={() => {
                  setSettings(false);
                  openExplorer();
                }}
                className="flex items-center justify-between rounded-[3px] px-2 py-2 text-left text-[0.72rem] text-haze/80 transition-colors hover:bg-white/5 hover:text-white"
              >
                <span className="flex items-center gap-2">
                  <Sun className="size-3.5 text-ion" /> Solar system explorer
                </span>
                <span className="mono text-[0.45rem] text-dust/50">{explorer ? 'ON' : 'E'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettings(false);
                  go('#sandbox');
                }}
                className="flex items-center justify-between rounded-[3px] px-2 py-2 text-left text-[0.72rem] text-haze/80 transition-colors hover:bg-white/5 hover:text-white"
              >
                <span className="flex items-center gap-2">
                  <Expand className="size-3.5 text-ion" /> Gravity sandbox
                </span>
                <span className="mono text-[0.45rem] text-dust/50">G</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettings(false);
                  go('#scale');
                }}
                className="flex items-center justify-between rounded-[3px] px-2 py-2 text-left text-[0.72rem] text-haze/80 transition-colors hover:bg-white/5 hover:text-white"
              >
                <span className="flex items-center gap-2">
                  <Ruler className="size-3.5 text-ion" /> Universe scale
                </span>
                <span className="mono text-[0.45rem] text-dust/50">U</span>
              </button>
            </div>

            <div className="mt-3 border-t border-white/10 pt-3">
              <p className="mono text-[0.45rem] leading-relaxed text-dust/45">
                {reduced
                  ? 'Reduced motion is on: smoothing, drift and ambient loops are off.'
                  : 'Shortcuts: 1–6 chapters · E explorer · G sandbox · U scale · I info · M mute · F fullscreen'}
              </p>
              <details className="mt-2">
                <summary className="mono cursor-pointer text-[0.45rem] text-dust/45 hover:text-haze">
                  All shortcuts
                </summary>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                  {SHORTCUTS.map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="font-mono text-[0.5rem] text-ion">{k}</dt>
                      <dd className="font-mono text-[0.5rem] text-dust/60">{v}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            </div>
          </div>
        </>
      )}

      {/* Chapter dots, phones only */}
      <nav
        aria-label="Chapters"
        className={`fixed inset-x-0 bottom-16 z-20 justify-center gap-2 lg:hidden ${journeyActive ? 'flex' : 'hidden'}`}
      >
        {chapters.map((c, i) => (
          <button
            key={c.id}
            type="button"
            onClick={() => jump(i)}
            aria-label={`Chapter ${i + 1}: ${c.id}`}
            aria-current={i === chapter ? 'true' : undefined}
            className={`h-1 rounded-full transition-all duration-300 ${
              i === chapter ? 'w-6 bg-ion' : 'w-2 bg-white/25'
            }`}
          />
        ))}
      </nav>
    </>
  );
}
