import type { Chapter } from '../content';
import { useReveals } from '../hooks/useReveals';
import { useCosmos } from '../store';

/**
 * One chapter of the journey. The section is 240svh tall and its content is
 * sticky, so the copy holds while the camera moves behind it. The camera is
 * driven by the section's progress in the scroll engine, not by this file.
 */
export function ChapterSection({ chapter }: { chapter: Chapter }) {
  const ref = useReveals<HTMLElement>();
  const explorer = useCosmos((s) => s.explorer);
  const freeCamera = explorer && chapter.id === 'solar-system';

  return (
    <section
      id={`chapter-${chapter.index}`}
      ref={ref}
      aria-labelledby={`chapter-title-${chapter.index}`}
      className="relative"
      style={{ height: '240svh' }}
    >
      <div className="sticky top-0 flex h-screen-s flex-col justify-end overflow-hidden px-5 pb-24 sm:px-8 md:justify-center md:px-[6vw] md:pb-0">
        {/* Vignette: keeps the copy readable over any scene without a card. */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(4,6,11,0.99)_0%,rgba(4,6,11,0.97)_55%,transparent_82%)] transition-opacity duration-500 md:bg-[linear-gradient(to_right,rgba(4,6,11,0.94)_0%,rgba(4,6,11,0.55)_38%,transparent_66%)] ${freeCamera ? 'opacity-0' : ''}`}
        />

        <div
          className={`relative w-full max-w-[30rem] transition-opacity duration-500 ${freeCamera ? 'pointer-events-none opacity-0' : ''}`}
        >
          <div className="flex items-center gap-3" data-reveal>
            <span className="mono text-[0.6rem] whitespace-nowrap text-ion">{chapter.kicker}</span>
            <span aria-hidden="true" className="hidden h-px w-8 shrink-0 bg-ion/50 sm:block" />
            <span className="mono hidden text-[0.55rem] text-dust/50 sm:inline">
              {String(chapter.index + 1).padStart(2, '0')} / 06
            </span>
          </div>

          <h2
            id={`chapter-title-${chapter.index}`}
            data-reveal
            style={{ transitionDelay: '80ms' }}
            className="mt-4 font-display text-[clamp(1.55rem,3.4vw,2.85rem)] leading-[1.08] text-white"
          >
            {chapter.title}
          </h2>

          <p
            data-reveal
            style={{ transitionDelay: '160ms' }}
            className="mt-4 max-w-[27rem] text-body text-haze/75"
          >
            {chapter.body}
          </p>

          <dl
            data-reveal
            style={{ transitionDelay: '240ms' }}
            className="mt-7 grid max-w-[26rem] grid-cols-2 gap-x-6 gap-y-4 border-t border-white/10 pt-5"
          >
            {chapter.facts.map((f) => (
              <div key={f.label}>
                <dt className="mono text-[0.5rem] text-dust/55">{f.label}</dt>
                <dd className="mt-1 font-mono text-[0.78rem] text-white tabular">{f.value}</dd>
              </div>
            ))}
          </dl>

          {chapter.note && (
            <p
              data-reveal
              style={{ transitionDelay: '300ms' }}
              className="mt-5 max-w-[27rem] border-l border-white/15 pl-3 text-[0.75rem] leading-relaxed text-dust/60 italic"
            >
              {chapter.note}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
