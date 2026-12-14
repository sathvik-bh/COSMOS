import type { PlanetBody } from './planets';

const KEY = 'cosmos.v14.exploration.missions';
const JOURNAL_KEY = 'cosmos.v15.exploration.journal';

export type Mission = { id: string; title: string; detail?: string; done: boolean };

export const MISSION_DEFS = [
  { id: 'land', title: 'Land on the selected body' },
  { id: 'sample1', title: 'Collect a geological sample' },
  { id: 'sample2', title: 'Collect a second sample' },
  { id: 'scan', title: 'Scan an unusual rock formation' },
  { id: 'crater', title: 'Investigate an impact crater' },
  { id: 'waypoint', title: 'Visit a research waypoint' },
  { id: 'photo', title: 'Photograph interesting terrain' },
  { id: 'return', title: 'Return samples to spacecraft' },
];

/** Body-specific objectives. The ids overlap the legacy list so old progress carries over. */
export const BODY_MISSION_DEFS: Record<PlanetBody, { id: string; title: string; detail: string }[]> = {
  moon: [
    { id: 'land', title: 'Touch down on the lunar surface', detail: 'Complete the descent and step out of the lander.' },
    { id: 'sample1', title: 'Collect a regolith sample', detail: 'Find a glowing sample and press E near it.' },
    { id: 'sample2', title: 'Collect a second sample', detail: 'Two samples give a better picture of the surface.' },
    { id: 'crater', title: 'Enter a crater floor', detail: 'Impact craters expose deeper material.' },
    { id: 'waypoint', title: 'Reach a research waypoint', detail: 'Waypoints mark safe survey stations.' },
    { id: 'rover', title: 'Drive the rover', detail: 'Board the rover near the lander and drive it.' },
    { id: 'return', title: 'Return to the lander', detail: 'Bring your samples back to the spacecraft.' },
  ],
  mars: [
    { id: 'land', title: 'Land in the Martian dust', detail: 'Complete the atmospheric entry and touch down.' },
    { id: 'sample1', title: 'Collect a basalt sample', detail: 'Basalt records ancient volcanic activity.' },
    { id: 'sample2', title: 'Collect a second sample', detail: 'Compare two rock types.' },
    { id: 'crater', title: 'Survey an impact crater', detail: 'Craters reveal buried layers.' },
    { id: 'ridge', title: 'Climb a rocky ridge', detail: 'Ridges show layered rock and wind erosion.' },
    { id: 'rover', title: 'Drive across the valley', detail: 'The rover covers ground faster than walking.' },
    { id: 'return', title: 'Return to the lander', detail: 'Bring your samples back to the spacecraft.' },
  ],
  mercury: [
    { id: 'land', title: 'Land on the scorched surface', detail: 'Complete the descent in harsh sunlight.' },
    { id: 'sample1', title: 'Collect a silicate sample', detail: 'Silicates are common in Mercury rock.' },
    { id: 'sample2', title: 'Collect a second sample', detail: 'Two samples give a better picture.' },
    { id: 'crater', title: 'Explore a deep crater', detail: 'Mercury is heavily cratered.' },
    { id: 'waypoint', title: 'Reach a research waypoint', detail: 'Find the survey marker.' },
    { id: 'rover', title: 'Drive the rover', detail: 'Board the rover and cross the cratered plain.' },
    { id: 'return', title: 'Return to the lander', detail: 'Bring your samples back to the spacecraft.' },
  ],
  titan: [
    { id: 'land', title: 'Descend through the orange haze', detail: 'Complete the slow, thick-atmosphere landing.' },
    { id: 'sample1', title: 'Collect an organic sample', detail: 'Titan is rich in organic compounds.' },
    { id: 'sample2', title: 'Collect a second sample', detail: 'Compare the sample with the first.' },
    { id: 'lake', title: 'Reach a methane lake shore', detail: 'Liquid methane and ethane pool in basins.' },
    { id: 'dune', title: 'Cross a dune field', detail: 'Wind builds dunes from organic grains.' },
    { id: 'rover', title: 'Drive the rover', detail: 'The rover handles the soft ground better.' },
    { id: 'return', title: 'Return to the lander', detail: 'Bring your samples back to the spacecraft.' },
  ],
  europa: [
    { id: 'land', title: 'Land on the ice', detail: 'Complete the descent and step onto the shell.' },
    { id: 'sample1', title: 'Collect an ice sample', detail: 'The ice shell may hide a global ocean.' },
    { id: 'sample2', title: 'Collect a second sample', detail: 'Compare clean ice with stained ice.' },
    { id: 'ice', title: 'Inspect an ice fracture', detail: 'Reddish stains may be salts from the ocean below.' },
    { id: 'waypoint', title: 'Reach a research waypoint', detail: 'Find the survey marker on the ice.' },
    { id: 'rover', title: 'Drive the rover', detail: 'Board the rover and cross the fractured plain.' },
    { id: 'return', title: 'Return to the lander', detail: 'Bring your samples back to the spacecraft.' },
  ],
};

export function bodyMissionDefs(body: PlanetBody) {
  return BODY_MISSION_DEFS[body] ?? BODY_MISSION_DEFS.moon;
}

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

export function resetMissions() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export type JournalEntry = {
  id: string;
  body: PlanetBody;
  title: string;
  detail: string;
  kind: 'sample' | 'landmark' | 'mission' | 'environment';
  at: number;
};

export function loadJournal(): JournalEntry[] {
  try {
    const raw = localStorage.getItem(JOURNAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as JournalEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveJournal(entries: JournalEntry[]) {
  try {
    localStorage.setItem(JOURNAL_KEY, JSON.stringify(entries.slice(0, 200)));
  } catch {
    /* ignore */
  }
}

export function addJournalEntry(entries: JournalEntry[], entry: JournalEntry): JournalEntry[] {
  if (entries.some((e) => e.id === entry.id)) return entries;
  const next = [entry, ...entries];
  saveJournal(next);
  return next;
}
