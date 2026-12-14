export type PlanetBody = 'moon' | 'mars' | 'mercury' | 'titan' | 'europa';

export type EnvironmentReadings = {
  pressure: string;
  temperature: string;
  radiation: string;
  wind: string;
};

export type BodyConfig = {
  id: PlanetBody;
  name: string;
  gravity: number; // m/s^2 (simulated)
  skyColor: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  sunIntensity: number;
  sunColor: string;
  sunAzimuth: number; // radians, where the sun sits in the sky
  sunElevation: number; // 0–1 of the horizon-to-zenith arc
  ambient: number;
  groundColor: string;
  rockColor: string;
  iceColor?: string;
  haze: boolean;
  hazeColor: string;
  hazeDensity: number;
  hasAtmosphere: boolean;
  skyObjects: 'earth' | 'jupiter' | 'sun' | 'none';
  description: string;
  terrainSeed: number;
  terrainScale: number; // horizontal scale
  terrainHeight: number; // vertical amplitude
  craterDensity: number;
  iceAmount: number;
  /** Ridge strength: mountains, walls and scarps. */
  ridge: number;
  /** Broad valley and basin carving. */
  valley: number;
  /** Wind-blown dune rhythm (atmospheric bodies). */
  dune: number;
  /** Fracture lines in the ice (Europa). */
  cracks: number;
  /** Colour of surface dust kicked up by movement. */
  dustColor: string;
  /** 0–1 how much dust movement raises. */
  dustAmount: number;
  entryEffect: 'none' | 'thin' | 'plasma' | 'haze';
  landmarkNames: string[];
  env: EnvironmentReadings;
  /** Short educational note shown in the discovery journal. */
  fieldNote: string;
};

export const BODIES: Record<PlanetBody, BodyConfig> = {
  moon: {
    id: 'moon',
    name: 'The Moon',
    gravity: 1.62,
    skyColor: '#05060a',
    fogColor: '#0a0b12',
    fogNear: 60,
    fogFar: 220,
    sunIntensity: 2.6,
    sunColor: '#fff5e0',
    sunAzimuth: -0.7,
    sunElevation: 0.62,
    ambient: 0.07,
    groundColor: '#8a8a8a',
    rockColor: '#6b6b6b',
    haze: false,
    hazeColor: '#000000',
    hazeDensity: 0,
    hasAtmosphere: false,
    skyObjects: 'earth',
    description: 'Airless grey regolith, sharp sunlight, low gravity. Scientifically inspired artistic simulation.',
    terrainSeed: 101,
    terrainScale: 0.06,
    terrainHeight: 6,
    craterDensity: 0.9,
    iceAmount: 0,
    ridge: 0.55,
    valley: 0.4,
    dune: 0,
    cracks: 0,
    dustColor: '#b8b8b8',
    dustAmount: 0.35,
    entryEffect: 'none',
    landmarkNames: ['Tranquility Basin', 'Hadley Rille', 'Copernicus Rim', 'Shackleton Scarp', 'Mare Ridge'],
    env: { pressure: '≈ 0 kPa (vacuum)', temperature: '−173 to 127 °C', radiation: 'High (no atmosphere)', wind: 'None' },
    fieldNote: 'Lunar regolith is sharp, glassy dust built up over billions of years of impacts. It is not soil.',
  },
  mars: {
    id: 'mars',
    name: 'Mars',
    gravity: 3.71,
    skyColor: '#2a1810',
    fogColor: '#c98a6a',
    fogNear: 70,
    fogFar: 260,
    sunIntensity: 2.0,
    sunColor: '#ffd9b0',
    sunAzimuth: 1.1,
    sunElevation: 0.5,
    ambient: 0.2,
    groundColor: '#b8623a',
    rockColor: '#8a4a2a',
    haze: true,
    hazeColor: '#d9a07a',
    hazeDensity: 0.003,
    hasAtmosphere: true,
    skyObjects: 'sun',
    description: 'Red-orange desert, rocky valleys, thin dusty atmosphere. Scientifically inspired artistic simulation.',
    terrainSeed: 202,
    terrainScale: 0.05,
    terrainHeight: 8,
    craterDensity: 0.4,
    iceAmount: 0,
    ridge: 0.85,
    valley: 0.75,
    dune: 0.5,
    cracks: 0,
    dustColor: '#d98a55',
    dustAmount: 0.7,
    entryEffect: 'thin',
    landmarkNames: ['Valles Marineris', 'Olympus Mons', 'Jezero Crater', 'Noctis Labyrinthus', 'Gale Rim'],
    env: { pressure: '≈ 0.6 kPa', temperature: '−125 to 20 °C', radiation: 'Moderate', wind: '5–30 m/s dust' },
    fieldNote: 'Mars has the tallest volcano in the solar system and a canyon system that would span a continent.',
  },
  mercury: {
    id: 'mercury',
    name: 'Mercury',
    gravity: 3.7,
    skyColor: '#020204',
    fogColor: '#050508',
    fogNear: 50,
    fogFar: 180,
    sunIntensity: 3.2,
    sunColor: '#fff8e0',
    sunAzimuth: 0.3,
    sunElevation: 0.75,
    ambient: 0.045,
    groundColor: '#7a7a7a',
    rockColor: '#4a4a4a',
    haze: false,
    hazeColor: '#000000',
    hazeDensity: 0,
    hasAtmosphere: false,
    skyObjects: 'sun',
    description: 'Heavily cratered, high-contrast, harsh sunlight. Scientifically inspired artistic simulation.',
    terrainSeed: 303,
    terrainScale: 0.07,
    terrainHeight: 7,
    craterDensity: 1.2,
    iceAmount: 0,
    ridge: 0.7,
    valley: 0.35,
    dune: 0,
    cracks: 0,
    dustColor: '#a8a8a8',
    dustAmount: 0.3,
    entryEffect: 'none',
    landmarkNames: ['Caloris Basin', 'Discovery Rupes', 'Borealis Scarp', 'Kuiper Crater', 'Rachmaninoff Basin'],
    env: { pressure: '≈ 0 kPa (vacuum)', temperature: '−180 to 430 °C', radiation: 'Very high', wind: 'None' },
    fieldNote: 'Mercury has almost no atmosphere, so its day side is very hot and its night side is very cold.',
  },
  titan: {
    id: 'titan',
    name: 'Titan',
    gravity: 1.35,
    skyColor: '#3a2a14',
    fogColor: '#c9a06a',
    fogNear: 30,
    fogFar: 150,
    sunIntensity: 1.0,
    sunColor: '#ffe8c0',
    sunAzimuth: -1.4,
    sunElevation: 0.3,
    ambient: 0.26,
    groundColor: '#8a6a4a',
    rockColor: '#5a4a3a',
    iceColor: '#b8c8d8',
    haze: true,
    hazeColor: '#d9b07a',
    hazeDensity: 0.008,
    hasAtmosphere: true,
    skyObjects: 'none',
    description: 'Orange haze, icy rocky terrain, hydrocarbon lakes (artistic). Scientifically inspired artistic simulation.',
    terrainSeed: 404,
    terrainScale: 0.055,
    terrainHeight: 5,
    craterDensity: 0.2,
    iceAmount: 0.5,
    ridge: 0.4,
    valley: 0.8,
    dune: 0.9,
    cracks: 0,
    dustColor: '#c9a06a',
    dustAmount: 0.45,
    entryEffect: 'haze',
    landmarkNames: ['Kraken Mare', 'Ligeia Mare', 'Doom Mons', 'Mithrim Montes', 'Selk Basin'],
    env: { pressure: '≈ 146 kPa', temperature: '≈ −179 °C', radiation: 'Low (thick haze)', wind: 'Methane haze' },
    fieldNote: 'Titan has lakes and rivers of liquid methane and ethane, not water, under an orange organic haze.',
  },
  europa: {
    id: 'europa',
    name: 'Europa',
    gravity: 1.31,
    skyColor: '#02040a',
    fogColor: '#a0b8d8',
    fogNear: 70,
    fogFar: 240,
    sunIntensity: 1.7,
    sunColor: '#e8f0ff',
    sunAzimuth: 0.9,
    sunElevation: 0.55,
    ambient: 0.18,
    groundColor: '#d8e4f0',
    rockColor: '#9ab0c8',
    iceColor: '#e8f4ff',
    haze: false,
    hazeColor: '#000000',
    hazeDensity: 0,
    hasAtmosphere: false,
    skyObjects: 'jupiter',
    description: 'Frozen surface, ice fractures, reflective ice. Scientifically inspired artistic simulation.',
    terrainSeed: 505,
    terrainScale: 0.06,
    terrainHeight: 4,
    craterDensity: 0.15,
    iceAmount: 1.0,
    ridge: 0.5,
    valley: 0.5,
    dune: 0,
    cracks: 1.0,
    dustColor: '#e8f4ff',
    dustAmount: 0.25,
    entryEffect: 'none',
    landmarkNames: ['Conamara Chaos', 'Thera Macula', 'Thrace Macula', 'Agenor Linea', 'Minos Linea'],
    env: { pressure: '≈ 0.1 µPa', temperature: '≈ −160 °C', radiation: 'High (Jupiter field)', wind: 'None' },
    fieldNote: 'Europa hides a global salt-water ocean below its ice shell. Its surface is crossed by long fractures.',
  },
};

export const BODY_LIST: PlanetBody[] = ['moon', 'mars', 'mercury', 'titan', 'europa'];

export function bodyConfig(id: PlanetBody): BodyConfig {
  return BODIES[id];
}

/** A stable, body-specific seed for a subsystem (terrain, rocks, missions). */
export function bodySeed(id: PlanetBody, channel: number): number {
  return BODIES[id].terrainSeed * 31 + channel * 977;
}
