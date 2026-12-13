export type Mission = {
  id: string;
  title: string;
  done: boolean;
};

const KEY = 'cosmos.v13.missions';

export const MISSION_DEFS: { id: string; title: string }[] = [
  { id: 'earth-orbit', title: 'Reach Earth orbit' },
  { id: 'moon', title: 'Visit the Moon' },
  { id: 'mars', title: 'Fly past Mars' },
  { id: 'saturn-rings', title: 'Explore Saturn’s rings' },
  { id: 'jupiter', title: 'Approach Jupiter' },
  { id: 'asteroid', title: 'Navigate an asteroid field' },
  { id: 'dock', title: 'Dock at the space station' },
  { id: 'pluto', title: 'Visit Pluto' },
];

export function loadMissions(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, boolean>;
  } catch {
    return {};
  }
}

export function saveMissions(state: Record<string, boolean>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}
