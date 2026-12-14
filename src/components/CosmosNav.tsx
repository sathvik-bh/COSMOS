import { useEffect } from 'react';
import { Beaker, BookOpen, Compass, Globe, Rocket, Settings as SettingsIcon, Sun, X } from 'lucide-react';
import { useCosmos } from '../store';
import { goTo, goToChapter } from '../lib/scroll';
import { audio } from '../lib/audio';

type Module = {
  id: string;
  label: string;
  hint: string;
  icon: typeof Compass;
  status: 'live' | 'planned';
  run: () => void;
};

/**
 * Elegant module switcher. Only modules with working functionality are
 * clickable; planned modules stay in the roadmap instead of opening empty pages.
 */
export function CosmosNav() {
  const open = useCosmos((s) => s.navOpen);
  const setOpen = useCosmos((s) => s.setNavOpen);
  const setExplorer = useCosmos((s) => s.setExplorer);
  const select = useCosmos((s) => s.select);
  const setSettingsOpen = useCosmos((s) => s.setSettingsOpen);
  const setSimulatorOpen = useCosmos((s) => s.setSimulatorOpen);
  const setExplorationOpen = useCosmos((s) => s.setExplorationOpen);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  const modules: Module[] = [
    {
      id: 'journey',
      label: 'Cosmic Journey',
      hint: 'Scroll from Earth to the edge of the observable universe.',
      icon: Compass,
      status: 'live',
      run: () => {
        setExplorer(false);
        goTo(0);
        audio.blip(440);
      },
    },
    {
      id: 'explorer',
      label: 'Solar System Explorer',
      hint: 'Free orbit camera, planet files and scale modes.',
      icon: Sun,
      status: 'live',
      run: () => {
        setExplorer(true);
        select(null);
        goToChapter(1);
        audio.blip(660);
      },
    },
    {
      id: 'laboratory',
      label: 'Cosmic Laboratory',
      hint: 'Gravity sandbox and the universe scale ladder.',
      icon: Beaker,
      status: 'live',
      run: () => {
        setExplorer(false);
        goTo('#sandbox');
        audio.blip(520);
      },
    },
    {
      id: 'spaceflight',
      label: 'Spaceflight Simulator',
      hint: 'Pilot a spacecraft through the solar system.',
      icon: Rocket,
      status: 'live',
      run: () => {
        setSimulatorOpen(true);
        audio.blip(700);
      },
    },
    {
      id: 'exploration',
      label: 'Planetary Exploration',
      hint: 'Land on and explore planetary surfaces.',
      icon: Globe,
      status: 'live',
      run: () => {
        setExplorationOpen(true);
        audio.blip(720);
      },
    },
    {
      id: 'encyclopedia',
      label: 'Space Encyclopedia',
      hint: 'Planned for a later phase — see ROADMAP.md.',
      icon: BookOpen,
      status: 'planned',
      run: () => {},
    },
    {
      id: 'settings',
      label: 'Settings',
      hint: 'Graphics, audio, motion and shortcuts.',
      icon: SettingsIcon,
      status: 'live',
      run: () => {
        setSettingsOpen(true);
        audio.blip(380);
      },
    },
  ];

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 sm:p-8" role="dialog" aria-modal="true" aria-labelledby="nav-title">
      <button
        type="button"
        aria-label="Close navigation"
        onClick={() => setOpen(false)}
        className="absolute inset-0 bg-void/60 backdrop-blur-[2px]"
      />
      <div className="panel relative mt-12 w-full max-w-[28rem] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="mono text-[0.5rem] text-ion">Navigation</p>
            <h2 id="nav-title" className="mt-1 font-display text-[1rem] tracking-[0.16em] text-white uppercase">
              COSMOS modules
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close"
            className="grid size-8 shrink-0 place-items-center rounded-full border border-white/15 text-dust transition-colors hover:border-white/40 hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>

        <ul className="mt-5 space-y-2">
          {modules.map((m) => {
            const Icon = m.icon;
            const live = m.status === 'live';
            return (
              <li key={m.id}>
                <button
                  type="button"
                  disabled={!live}
                  onClick={() => {
                    if (!live) return;
                    m.run();
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-[6px] border px-3 py-3 text-left transition-colors ${
                    live
                      ? 'border-white/10 text-haze hover:border-ion/50 hover:text-white'
                      : 'cursor-not-allowed border-white/5 text-dust/40'
                  }`}
                >
                  <span className={`grid size-9 shrink-0 place-items-center rounded-full ${live ? 'bg-white/5 text-ion' : 'bg-white/[0.03] text-dust/30'}`}>
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-[0.72rem] tracking-[0.14em] text-white uppercase">{m.label}</span>
                    <span className="mt-0.5 block text-[0.75rem] leading-snug text-dust/70">{m.hint}</span>
                  </span>
                  <span className={`mono shrink-0 text-[0.45rem] ${live ? 'text-ion' : 'text-dust/30'}`}>
                    {live ? 'Open' : 'Planned'}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <p className="mono mt-4 border-t border-white/10 pt-3 text-[0.45rem] leading-relaxed text-dust/40">
          Unfinished modules are tracked in ROADMAP.md and are not opened as empty pages.
        </p>
      </div>
    </div>
  );
}
