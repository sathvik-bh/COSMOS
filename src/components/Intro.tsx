import { useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowDown, ArrowRight, AudioLines } from 'lucide-react';
import { hero } from '../content';
import { useCosmos } from '../store';
import { unlockScroll } from '../lib/scroll';
import { audio } from '../lib/audio';

/**
 * The opening. A still frame of deep space, the wordmark, and one decision.
 * Begin Exploration runs a hyperspace flash and hands the scroll to the
 * journey; Skip goes straight in. Audio only starts from this click.
 */
export function Intro() {
  const introDone = useCosmos((s) => s.introDone);
  const begin = useCosmos((s) => s.begin);
  const reduced = useCosmos((s) => s.reduced);
  const setMuted = useCosmos((s) => s.setMuted);
  const root = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const [leaving, setLeaving] = useState(false);

  const launch = (withSound: boolean) => {
    if (leaving) return;
    setLeaving(true);
    unlockScroll();
    if (withSound) {
      void audio.start().then(() => {
        setMuted(false);
        audio.setMuted(false);
        audio.whoosh();
      });
    }

    if (reduced || !root.current || !flash.current) {
      begin();
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => begin(),
    });
    tl.set(flash.current, { opacity: 0 })
      .to(flash.current, { opacity: 1, duration: 0.42, ease: 'power2.in' }, 0.05)
      .to(root.current, { opacity: 0, scale: 1.06, duration: 0.75, ease: 'power2.inOut' }, 0.2)
      .to(flash.current, { opacity: 0, duration: 1.1, ease: 'power2.out' }, 0.7);
  };

  if (introDone) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-40">
      <div
        ref={flash}
        aria-hidden="true"
        className="warp absolute inset-0 opacity-0"
        style={{ willChange: 'opacity' }}
      />
      <div
        ref={root}
        className="pointer-events-auto relative flex h-full flex-col justify-between overflow-hidden bg-[radial-gradient(85%_70%_at_56%_42%,rgba(4,6,11,0.42),rgba(4,6,11,0.95)_78%)] px-5 pt-5 pb-6 sm:px-8 md:px-[4vw] md:pt-7"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_60%_at_56%_42%,rgba(30,55,92,0.34),transparent_70%)]"
        />
        <div className="relative flex items-start justify-between" aria-hidden="true">
          <p className="mono text-[0.6rem] text-dust/70">Deep field survey · DS-01</p>
          <p className="mono hidden text-[0.6rem] text-dust/50 sm:block">
            RA 17h 45m · Dec −29° 00′
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-[68rem]">
          <div className="hero-in" style={{ animationDelay: '120ms' }}>
            <p className="mono flex items-center gap-3 text-[0.6rem] text-ion uppercase sm:text-label">
              <span className="inline-block size-1.5 rounded-full bg-ion animate-pulse-dot" />
              An interactive journey
            </p>
          </div>

          <div
            className="hero-in mt-5 font-display text-[clamp(2.6rem,12vw,10.5rem)] leading-[0.92] text-white uppercase"
            style={{ animationDelay: '220ms', letterSpacing: '0.04em' }}
          >
            {hero.wordmark}
          </div>

          <div
            className="hero-in mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
            style={{ animationDelay: '380ms' }}
          >
            <p className="max-w-[34rem] font-sans text-[clamp(1.15rem,2vw,1.7rem)] leading-[1.35] text-haze">
              Beyond the <em className="font-serif text-[1.12em] text-white italic">Observable</em> Universe
            </p>
            <p className="mono hidden text-[0.575rem] text-dust/60 md:block md:text-right">
              Scroll · Click · Explore
              <br />
              Six chapters · 10³⁰ metres
            </p>
          </div>

          <p
            className="hero-in mt-6 max-w-[36rem] text-body text-dust md:mt-8"
            style={{ animationDelay: '480ms' }}
          >
            {hero.lead}
          </p>

          <div
            className="hero-in mt-8 flex flex-wrap items-center gap-3 md:mt-10"
            style={{ animationDelay: '560ms' }}
          >
            <button
              type="button"
              onClick={() => launch(true)}
              disabled={leaving}
              className="group flex items-center gap-3 rounded-full bg-white px-6 py-3.5 font-mono text-[0.6875rem] tracking-[0.16em] text-void uppercase transition-colors duration-200 hover:bg-ion disabled:opacity-70"
            >
              {hero.begin}
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
            </button>
            <button
              type="button"
              onClick={() => launch(false)}
              className="rounded-full border border-white/20 px-5 py-3.5 font-mono text-[0.625rem] tracking-[0.16em] text-haze/70 uppercase transition-colors duration-200 hover:border-white/50 hover:text-white"
            >
              {hero.skip}
            </button>
          </div>
        </div>

        <div className="relative flex items-end justify-between gap-4 border-t border-white/10 pt-4">
          <div className="flex flex-wrap gap-x-5 gap-y-1 sm:gap-8">
            {hero.readout.map((r, i) => (
              <p
                key={r}
                className={`mono text-[0.5rem] text-dust/50 sm:text-[0.575rem] ${i === 0 ? 'hidden sm:block' : ''}`}
              >
                {r}
              </p>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <p className="mono hidden text-[0.5rem] text-dust/50 sm:block">
              <AudioLines className="mr-1.5 inline size-3 align-[-2px]" />
              Ambient audio on begin
            </p>
            <span className="flex items-center gap-1.5 font-mono text-[0.55rem] tracking-[0.16em] text-haze/60 uppercase">
              Scroll <ArrowDown className="size-3 animate-drift-down" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
