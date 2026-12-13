import { useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Ruler } from 'lucide-react';
import { scaleCopy } from '../content';
import { formatScientific, scaleMax, scaleMin, scaleSteps } from '../data/scale';
import { logPosition } from '../lib/math';
import { useReveals } from '../hooks/useReveals';

const LAST = scaleSteps.length - 1;

/**
 * A logarithmic ladder. One slider moves the scale; the circle grows with the
 * log of the diameter, so each step is visibly smaller than the last.
 */
export function ScaleExplorer() {
  const ref = useReveals<HTMLElement>();
  const [pos, setPos] = useState(0);
  const index = Math.min(LAST, Math.max(0, Math.round(pos)));
  const step = scaleSteps[index];
  const previous = scaleSteps[Math.max(0, index - 1)];
  const ratio = index === 0 ? 1 : step.sizeM / previous.sizeM;

  const diameter = 18 + logPosition(step.sizeM, scaleMin, scaleMax) * 300;
  const fill = index / LAST;

  return (
    <section
      id="scale"
      ref={ref}
      aria-labelledby="scale-title"
      className="relative z-10 overflow-hidden bg-void px-5 pt-24 pb-32 sm:px-8 md:px-[6vw] md:py-32"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(to_right,transparent,rgba(255,255,255,0.16),transparent)]"
      />
      <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div>
          <p className="mono text-ion" data-reveal>
            {scaleCopy.kicker}
          </p>
          <h2
            id="scale-title"
            data-reveal
            style={{ transitionDelay: '80ms' }}
            className="mt-4 font-display text-[clamp(1.7rem,3.4vw,3rem)] leading-[1.08] text-white"
          >
            {scaleCopy.title}
          </h2>
          <p data-reveal style={{ transitionDelay: '150ms' }} className="mt-5 max-w-[30rem] text-body text-haze/70">
            {scaleCopy.body}
          </p>

          <div data-reveal style={{ transitionDelay: '210ms' }} className="mt-8 border-t border-white/10 pt-6">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-[0.55rem] text-dust/50 tabular">
                {String(index).padStart(2, '0')} / {String(LAST).padStart(2, '0')}
              </span>
              <h3 className="font-display text-[1.35rem] tracking-wide text-white">{step.name}</h3>
            </div>
            <p className="mt-2 font-mono text-[0.85rem] text-ion tabular">{step.sizeLabel}</p>
            <p className="mt-2 text-body text-haze/80">{step.compare}</p>
            <p className="mt-2 max-w-[28rem] text-[0.85rem] leading-relaxed text-dust/70">{step.body}</p>
            <p className="mono mt-4 text-[0.5rem] text-dust/45">
              {index === 0 ? 'Starting scale' : `×${ratio >= 1000 ? ratio.toExponential(1).replace('e+', ' × 10^') : Math.round(ratio).toLocaleString('en-US')} from the previous step`}
            </p>
          </div>

          <div data-reveal style={{ transitionDelay: '260ms' }} className="mt-8 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPos(Math.max(0, index - 1))}
              disabled={index === 0}
              className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-2 font-mono text-[0.5rem] tracking-[0.12em] text-haze/80 uppercase transition-colors hover:border-white/40 hover:text-white disabled:opacity-30"
            >
              <ChevronLeft className="size-3" /> Smaller
            </button>
            <button
              type="button"
              onClick={() => setPos(Math.min(LAST, index + 1))}
              disabled={index === LAST}
              className="flex items-center gap-1.5 rounded-full bg-white px-3 py-2 font-mono text-[0.5rem] tracking-[0.12em] text-void uppercase transition-colors hover:bg-ion disabled:opacity-30"
            >
              Larger <ChevronRight className="size-3" />
            </button>
            <a
              href="#closing"
              className="ml-auto flex items-center gap-1.5 font-mono text-[0.5rem] tracking-[0.12em] text-dust uppercase transition-colors hover:text-white"
            >
              End of the ladder <ArrowRight className="size-3" />
            </a>
          </div>

          <ol className="mt-8 hidden grid-cols-2 gap-x-6 gap-y-1.5 sm:grid" aria-label="Scale steps">
            {scaleSteps.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setPos(i)}
                  aria-current={i === index ? 'true' : undefined}
                  className={`flex w-full items-baseline gap-2 border-b border-white/5 py-1.5 text-left transition-colors ${
                    i === index ? 'text-white' : 'text-dust/60 hover:text-haze'
                  }`}
                >
                  <span className={`font-mono text-[0.5rem] ${i === index ? 'text-ion' : 'text-dust/35'}`}>
                    {String(i).padStart(2, '0')}
                  </span>
                  <span className="text-[0.75rem]">{s.name}</span>
                  <span className="ml-auto font-mono text-[0.45rem] text-dust/40">
                    {s.sizeM < 1e5 ? s.sizeLabel : formatScientific(s.sizeM)} m
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div data-reveal style={{ transitionDelay: '120ms' }}>
          <div className="relative flex aspect-square max-h-[58svh] w-full items-center justify-center overflow-hidden rounded-[6px] border border-white/10 bg-[radial-gradient(circle_at_50%_40%,rgba(28,45,74,0.55),rgba(5,7,13,0.9)_70%)]">
            <div className="brackets absolute inset-4 text-white/15" aria-hidden="true" />

            {/* The object, at its log-scaled diameter. */}
            <div
              className="relative rounded-full bg-[radial-gradient(circle_at_35%_30%,#bfe0ff,#4b82c7_45%,#0b1526_78%)] shadow-[0_0_60px_rgba(111,182,255,0.25)] transition-[width,height] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{ width: `${diameter}px`, height: `${diameter}px` }}
              aria-hidden="true"
            >
              <div className="absolute inset-0 rounded-full ring-1 ring-white/25" />
            </div>

            <div className="pointer-events-none absolute inset-x-4 top-3 flex justify-between font-mono text-[0.45rem] tracking-[0.12em] text-dust/50 uppercase">
              <span>{step.sizeLabel}</span>
              <span>log scale</span>
            </div>
            <p className="pointer-events-none absolute inset-x-4 bottom-3 text-center font-mono text-[0.5rem] tracking-[0.14em] text-dust/50 uppercase">
              {step.name}
            </p>
          </div>

          <div className="mt-5">
            <label className="block">
              <span className="mono flex items-center justify-between text-[0.5rem] text-dust/60">
                <span className="flex items-center gap-1.5">
                  <Ruler className="size-3 text-ion" /> Scale position
                </span>
                <span className="text-haze/70">{step.sizeLabel}</span>
              </span>
              <input
                type="range"
                min={0}
                max={LAST}
                step={0.01}
                value={pos}
                onChange={(e) => setPos(Number(e.target.value))}
                aria-label="Universe scale, from a human to the observable universe"
                className="mt-3 h-1 w-full cursor-pointer accent-ion"
              />
            </label>
            <div className="relative mt-2 h-5" aria-hidden="true">
              <span className="absolute inset-x-0 top-1.5 h-px bg-white/15" />
              <span
                className="absolute top-1.5 left-0 h-px bg-ion transition-[width] duration-300"
                style={{ width: `${fill * 100}%` }}
              />
              {scaleSteps.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  tabIndex={-1}
                  onClick={() => setPos(i)}
                  style={{ left: `${(i / LAST) * 100}%` }}
                  className="absolute top-0.5 -translate-x-1/2 p-1"
                  aria-label={`Go to ${s.name}`}
                >
                  <span
                    className={`block size-2 rounded-full border transition-colors ${
                      i <= index ? 'border-ion bg-ion' : 'border-white/30 bg-void'
                    }`}
                  />
                </button>
              ))}
            </div>
            <div className="mt-1 flex justify-between font-mono text-[0.45rem] tracking-[0.12em] text-dust/40 uppercase">
              <span>1.7 m</span>
              <span className="hidden sm:inline">light years</span>
              <span>9.3 × 10^10 ly</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
