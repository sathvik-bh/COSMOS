import * as THREE from 'three';
import { planets } from '../data/planets';

export type Destination = {
  id: string;
  name: string;
  position: THREE.Vector3;
  radius: number; // collision/observation radius
  kind: 'planet' | 'moon' | 'station' | 'pluto' | 'sun';
  info: string;
};

export const STATION_POS = new THREE.Vector3(12, 2, -6);

export function buildDestinations(): Destination[] {
  const out: Destination[] = [];
  // Sun
  out.push({ id: 'sun', name: 'The Sun', position: new THREE.Vector3(0, 0, 0), radius: 4, kind: 'sun', info: 'G-type main-sequence star.' });
  for (const p of planets) {
    const ang = p.phase;
    const r = p.displayOrbit;
    const pos = new THREE.Vector3(Math.cos(ang) * r, 0, Math.sin(ang) * r);
    out.push({
      id: p.id,
      name: p.name,
      position: pos,
      radius: Math.max(0.6, p.displayRadius * 2.5),
      kind: 'planet',
      info: p.blurb,
    });
  }
  // Pluto (dwarf planet) - add manually
  out.push({
    id: 'pluto',
    name: 'Pluto',
    position: new THREE.Vector3(Math.cos(1.1) * 27, 0, Math.sin(1.1) * 27),
    radius: 0.4,
    kind: 'pluto',
    info: 'Dwarf planet in the Kuiper belt.',
  });
  // Moon near Earth
  const earth = out.find((d) => d.id === 'earth')!;
  out.push({
    id: 'moon',
    name: 'The Moon',
    position: earth.position.clone().add(new THREE.Vector3(1.2, 0.2, 0.6)),
    radius: 0.35,
    kind: 'moon',
    info: 'Earth’s natural satellite.',
  });
  // Space station
  out.push({
    id: 'station',
    name: 'Orbital Station',
    position: STATION_POS.clone(),
    radius: 1.2,
    kind: 'station',
    info: 'Orbital research station with docking port.',
  });
  return out;
}

export const DESTINATIONS = buildDestinations();
export const destinationById = (id: string | null) => DESTINATIONS.find((d) => d.id === id) ?? null;
