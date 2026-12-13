import { ArrowRight, ArrowUp } from 'lucide-react';
import { closing, credits } from '../content';
import { goTo } from '../lib/scroll';
import { useReveals } from '../hooks/useReveals';
import { useCosmos } from '../store';
import { audio } from '../lib/audio';

export function Closing() {
  const ref = useReveals<HTMLElement>();
  const setExplorer = useCosmos((s) => s.setExplorer);

  return (
    <section id="closing" ref={ref} className="relative z-10 overflow-x-clip bg-void px-5 pt-32 pb-20 sm:px-8 md:px-[6vw] md:pt-36">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[42rem] bg-[radial-gradient(70%_60%_at_50%_0%,rgba(60,95,150,0.18),transparent_70%)]"
      />
      <div className="relative mx-auto max-w-[52rem] text-center">
        <p className="mono text-ion" data-reveal>
          {closing.kicker}
        </p>
        <h2
          data-reveal
          style={{ transitionDelay: '90ms' }}
          className="mt-5 font-display text-[clamp(1.8rem,4.2vw,3.6rem)] leading-[1.06] text-white"
        >
          {closing.title}
        </h2>
        <p
          data-reveal
          style={{ transitionDelay: '170ms' }}
          className="mx-auto mt-5 max-w-[36rem] text-lead text-haze/70"
        >
          {closing.body}
        </p>

        <div
          data-reveal
          style={{ transitionDelay: '240ms' }}
          className="mt-9 flex flex-wrap items-center justify-center gap-2.5"
        >
          <button
            type="button"
            onClick={() => {
              setExplorer(false);
              goTo(0);
              audio.blip(520);
            }}
            className="flex items-center gap-2 rounded-full bg-white px-5 py-3 font-mono text-[0.575rem] tracking-[0.14em] text-void uppercase transition-colors hover:bg-ion"
          >
            {closing.ctaHome} <ArrowUp className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => goTo('#scale')}
            className="flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 font-mono text-[0.575rem] tracking-[0.14em] text-haze/80 uppercase transition-colors hover:border-white/50 hover:text-white"
          >
            {closing.ctaScale} <ArrowRight className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => goTo('#sandbox')}
            className="flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 font-mono text-[0.575rem] tracking-[0.14em] text-haze/80 uppercase transition-colors hover:border-white/50 hover:text-white"
          >
            {closing.ctaSandbox} <ArrowRight className="size-3.5" />
          </button>
        </div>
      </div>

      <div className="relative mt-20 border-t border-white/10 pt-10 pb-24 md:pb-28">
        <p
          aria-hidden="true"
          className="select-none text-center font-display text-[clamp(2.4rem,11.5vw,10rem)] leading-[0.8] tracking-[0.02em] text-white/[0.07]"
        >
          COSMOS
        </p>
        <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mono text-[0.55rem] text-haze/70">COSMOS — Beyond the Observable Universe</p>
            <p className="mt-2 max-w-[30rem] text-[0.8rem] leading-relaxed text-dust/60">{credits.line}</p>
            <p className="mt-1 max-w-[30rem] text-[0.8rem] leading-relaxed text-dust/50">{credits.built}</p>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {[
              { label: 'NASA Science', href: 'https://science.nasa.gov/' },
              { label: 'ESA', href: 'https://www.esa.int/' },
              { label: 'Solar System Scope', href: 'https://www.solarsystemscope.com/textures/' },
            ].map((l) => (
              <a
                key={l.href}
                href={l.href}
                target="_blank"
                rel="noreferrer"
                className="mono text-[0.5rem] text-dust/60 underline-offset-4 transition-colors hover:text-white hover:underline"
              >
                {l.label} ↗
              </a>
            ))}
          </div>
        </div>
        <div className="mt-8 flex flex-col gap-3 border-t border-white/5 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="mono text-[0.45rem] leading-relaxed text-dust/35">
            No account. No tracking. Everything runs in your browser.
          </p>
          <button
            type="button"
            onClick={() => goTo(0)}
            className="mono flex shrink-0 items-center gap-1.5 text-[0.45rem] text-dust/50 uppercase transition-colors hover:text-white"
          >
            {credits.back} <ArrowUp className="size-3" />
          </button>
        </div>
      </div>
    </section>
  );
}
