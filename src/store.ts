import { create } from 'zustand';
import { detectQuality, type Quality } from './lib/quality';

export type PanelId = null;

type CosmosState = {
  /** 0–5, the journey chapter currently in view. */
  chapter: number;
  setChapter: (n: number) => void;
  introDone: boolean;
  begin: () => void;

  quality: Quality;
  setQuality: (q: Quality) => void;
  qualityAuto: boolean;
  setQualityAuto: (v: boolean) => void;
  autoTier: (q: Quality) => void;

  muted: boolean;
  volume: number;
  setMuted: (v: boolean) => void;
  toggleMute: () => void;
  setVolume: (v: number) => void;

  /* Solar explorer */
  explorer: boolean;
  setExplorer: (v: boolean) => void;
  selected: string | null;
  select: (id: string | null) => void;
  orbits: boolean;
  toggleOrbits: () => void;
  paused: boolean;
  togglePaused: () => void;
  speed: number;
  setSpeed: (v: number) => void;
  relative: boolean;
  toggleRelative: () => void;
  cameraNonce: number;
  resetCamera: () => void;

  /* Info sheet */
  infoOpen: boolean;
  setInfoOpen: (v: boolean) => void;

  /* Settings sheet */
  settingsOpen: boolean;
  setSettingsOpen: (v: boolean) => void;

  /* Module navigation */
  navOpen: boolean;
  setNavOpen: (v: boolean) => void;

  journeyActive: boolean;
  setJourneyActive: (v: boolean) => void;

  /* Spaceflight simulator */
  simulatorOpen: boolean;
  setSimulatorOpen: (v: boolean) => void;

  /* Planetary exploration */
  explorationOpen: boolean;
  setExplorationOpen: (v: boolean) => void;
  landingBody: string | null;
  setLandingBody: (v: string | null) => void;

  reduced: boolean;
  setReduced: (v: boolean) => void;
};

export const useCosmos = create<CosmosState>((set) => ({
  chapter: 0,
  setChapter: (n) => set((s) => (s.chapter === n ? s : { chapter: n })),
  introDone: false,
  begin: () => set({ introDone: true }),

  quality: detectQuality(),
  setQuality: (q) => set({ quality: q, qualityAuto: false }),
  qualityAuto: true,
  setQualityAuto: (v) => set({ qualityAuto: v }),
  autoTier: (q) => set((s) => (s.qualityAuto ? { quality: q } : s)),

  muted: true,
  volume: 0.5,
  setMuted: (v) => set({ muted: v }),
  toggleMute: () => set((s) => ({ muted: !s.muted })),
  setVolume: (v) => set({ volume: v }),

  explorer: false,
  setExplorer: (v) => set({ explorer: v }),
  selected: null,
  select: (id) => set({ selected: id }),
  orbits: true,
  toggleOrbits: () => set((s) => ({ orbits: !s.orbits })),
  paused: false,
  togglePaused: () => set((s) => ({ paused: !s.paused })),
  speed: 1,
  setSpeed: (v) => set({ speed: v }),
  relative: false,
  toggleRelative: () => set((s) => ({ relative: !s.relative })),
  cameraNonce: 0,
  resetCamera: () => set((s) => ({ selected: null, cameraNonce: s.cameraNonce + 1 })),

  infoOpen: false,
  setInfoOpen: (v) => set({ infoOpen: v }),

  settingsOpen: false,
  setSettingsOpen: (v) => set({ settingsOpen: v }),

  navOpen: false,
  setNavOpen: (v) => set({ navOpen: v }),

  journeyActive: true,
  setJourneyActive: (v) => set({ journeyActive: v }),

  simulatorOpen: false,
  setSimulatorOpen: (v) => set({ simulatorOpen: v }),

  explorationOpen: false,
  setExplorationOpen: (v) => set({ explorationOpen: v }),
  landingBody: null,
  setLandingBody: (v) => set({ landingBody: v }),

  reduced: false,
  setReduced: (v) => set({ reduced: v }),
}));
