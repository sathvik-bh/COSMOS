import { useEffect } from 'react';
import { Intro } from './components/Intro';
import { Hud } from './components/Hud';
import { Universe } from './three/Universe';
import { Journey } from './components/Journey';
import { GravitySandbox } from './components/GravitySandbox';
import { ScaleExplorer } from './components/ScaleExplorer';
import { Closing } from './components/Closing';
import { InfoPanel } from './components/InfoPanel';
import { SolarDock } from './components/SolarDock';
import { AdaptiveQuality } from './components/AdaptiveQuality';
import { useReducedMotion } from './hooks/useEnvironment';
import { startScroll } from './lib/scroll';
import { useCosmos } from './store';

export default function App() {
  const reduced = useReducedMotion();
  const setReduced = useCosmos((s) => s.setReduced);
  const setChapter = useCosmos((s) => s.setChapter);
  const introDone = useCosmos((s) => s.introDone);
  const chapter = useCosmos((s) => s.chapter);
  const setJourneyActive = useCosmos((s) => s.setJourneyActive);

  useEffect(() => {
    setReduced(reduced);
  }, [reduced, setReduced]);

  // One scroll model for the page: Lenis + ScrollTrigger + a plain progress object.
  useEffect(() => startScroll(reduced, setChapter), [reduced, setChapter]);

  // The intro holds the page still until the visitor begins.
  useEffect(() => {
    document.documentElement.style.overflow = introDone ? '' : 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [introDone]);

  // Stop the WebGL stage's render loop once the journey has scrolled away.
  useEffect(() => {
    const journey = document.getElementById('journey');
    if (!journey) return;
    const io = new IntersectionObserver(
      ([entry]) => setJourneyActive(entry.isIntersecting),
      { threshold: 0 },
    );
    io.observe(journey);
    return () => io.disconnect();
  }, [setJourneyActive]);

  return (
    <>
      <a
        href="#journey"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:font-mono focus:text-[0.65rem] focus:tracking-widest focus:text-void focus:uppercase"
      >
        Skip to the journey
      </a>

      <h1 className="sr-only">COSMOS — Beyond the Observable Universe</h1>
      <AdaptiveQuality />
      <Universe />
      <Intro />
      <Hud />
      {introDone && chapter === 1 && <SolarDock />}

      <main className="relative z-10">
        <Journey />
        <GravitySandbox />
        <ScaleExplorer />
        <Closing />
      </main>

      <InfoPanel />
    </>
  );
}
