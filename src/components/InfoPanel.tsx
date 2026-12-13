import { useEffect } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { chapters } from '../content';
import { planetById, sun } from '../data/planets';
import { lockScroll } from '../lib/scroll';
import { useCosmos } from '../store';

const SOURCES: Record<string, { label: string; href: string }[]> = {
  earth: [{ label: 'NASA · Earth facts', href: 'https://science.nasa.gov/earth/facts/' }],
  'solar-system': [
    { label: 'NASA · Solar system', href: 'https://science.nasa.gov/solar-system/' },
    { label: 'NASA · Planetary fact sheets', href: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/' },
  ],
  'milky-way': [{ label: 'NASA · Galaxies', href: 'https://science.nasa.gov/universe/galaxies/' }],
  nebulae: [{ label: 'NASA · Nebulae', href: 'https://science.nasa.gov/universe/nebulae/' }],
  'black-holes': [{ label: 'NASA · Black holes', href: 'https://science.nasa.gov/universe/black-holes/' }],
  frontier: [{ label: 'NASA · The universe', href: 'https://science.nasa.gov/universe/' }],
};

/**
 * One information sheet for the whole experience: the selected planet when
 * there is one, otherwise the chapter in view. Escape or the backdrop closes it.
 */
export function InfoPanel() {
  const open = useCosmos((s) => s.infoOpen);
  const setOpen = useCosmos((s) => s.setInfoOpen);
  const chapterIndex = useCosmos((s) => s.chapter);
  const selected = useCosmos((s) => s.selected);
  const select = useCosmos((s) => s.select);
  const chapter = chapters[chapterIndex] ?? chapters[0];
  const planet = planetById(selected);

  useEffect(() => {
    if (!open) return;
    lockScroll(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      lockScroll(false);
    };
  }, [open, setOpen]);

  if (!open) return null;

  const close = () => {
    setOpen(false);
    select(null);
  };

  const sources = SOURCES[planet ? 'solar-system' : chapter.id] ?? [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="info-title">
      <button
        type="button"
        aria-label="Close information panel"
        onClick={close}
        className="absolute inset-0 bg-void/55 backdrop-blur-[2px]"
      />
      <aside className="panel thin-scroll relative mt-auto max-h-[88svh] w-full overflow-y-auto rounded-b-none border-x-0 border-b-0 p-5 sm:p-6 md:mt-0 md:mr-4 md:mb-4 md:max-h-[calc(100svh-2rem)] md:w-[24rem] md:rounded-[6px] md:border">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="mono text-[0.55rem] text-ion">
              {planet ? 'Planetary file' : 'Chapter data'}
            </p>
            <h2 id="info-title" className="mt-2 font-display text-[1.35rem] leading-tight text-white">
              {planet ? planet.name : chapter.kicker.replace(/^Chapter \d+ · /, '')}
            </h2>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="grid size-8 shrink-0 place-items-center rounded-full border border-white/15 text-dust transition-colors hover:border-white/40 hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>

        {planet ? (
          <>
            <p className="mt-4 text-[0.875rem] leading-relaxed text-haze/80">{planet.detail}</p>
            <dl className="mt-6 grid grid-cols-2 gap-x-5 gap-y-4 border-t border-white/10 pt-5">
              {[
                ['Type', planet.type],
                ['Diameter', `${planet.diameterKm.toLocaleString('en-US')} km`],
                ['Distance from Sun', `${planet.au} AU`],
                ['Orbital period', `${planet.periodDays.toLocaleString('en-US')} days`],
                ['Rotation', `${Math.abs(planet.rotationHours).toLocaleString('en-US')} h`],
                ['Moons', String(planet.moons)],
                ['Gravity', planet.gravity],
                ['Mean temp.', `${planet.tempC.toLocaleString('en-US')} °C`],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="mono text-[0.5rem] text-dust/55">{k}</dt>
                  <dd className="mt-1 font-mono text-[0.78rem] text-white tabular">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 border-l border-ion/40 pl-3 text-[0.75rem] leading-relaxed text-dust/65">
              {planet.blurb} Distances and sizes in the scene are compressed unless relative scale is on.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href={`https://science.nasa.gov/${planet.id}/`}
                target="_blank"
                rel="noreferrer"
                className="mono inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-[0.5rem] text-haze/80 transition-colors hover:border-ion hover:text-white"
              >
                NASA fact sheet <ArrowUpRight className="size-3" />
              </a>
              <a
                href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/"
                target="_blank"
                rel="noreferrer"
                className="mono inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-[0.5rem] text-haze/80 transition-colors hover:border-ion hover:text-white"
              >
                NSSDCA data <ArrowUpRight className="size-3" />
              </a>
            </div>
          </>
        ) : (
          <>
            <p className="mt-4 text-[0.875rem] leading-relaxed text-haze/80">{chapter.body}</p>
            <dl className="mt-6 space-y-3 border-t border-white/10 pt-5">
              {chapter.facts.map((f) => (
                <div key={f.label} className="flex items-baseline justify-between gap-4">
                  <dt className="mono text-[0.5rem] text-dust/55">{f.label}</dt>
                  <dd className="font-mono text-[0.78rem] text-white tabular">{f.value}</dd>
                </div>
              ))}
            </dl>
            {chapter.id === 'solar-system' && (
              <p className="mt-5 border-l border-white/15 pl-3 text-[0.75rem] leading-relaxed text-dust/65">
                {sun.name}: {sun.diameterKm.toLocaleString('en-US')} km across, {sun.surface} at the
                surface. {sun.blurb}
              </p>
            )}
            {chapter.note && (
              <p className="mt-5 border-l border-ion/40 pl-3 text-[0.75rem] leading-relaxed text-dust/65">
                {chapter.note}
              </p>
            )}
            <div className="mt-6 flex flex-wrap gap-2">
              {sources.map((s) => (
                <a
                  key={s.href}
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  className="mono inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-[0.5rem] text-haze/80 transition-colors hover:border-ion hover:text-white"
                >
                  {s.label} <ArrowUpRight className="size-3" />
                </a>
              ))}
            </div>
          </>
        )}

        <p className="mono mt-6 border-t border-white/10 pt-4 text-[0.5rem] leading-relaxed text-dust/40">
          Scientific figures are rounded. Visualisations are artist impressions, not photographs.
        </p>
      </aside>
    </div>
  );
}
