/**
 * Planet data. Figures are rounded NASA values (Solar System Exploration
 * fact sheets). `displayRadius` and `displayOrbit` are artistic compression
 * for the 3D scene; the true values are shown in the interface.
 */

export type Planet = {
  id: string;
  name: string;
  nameShort: string;
  texture: string;
  color: string;
  /** Equatorial diameter, km. */
  diameterKm: number;
  /** Semi-major axis, AU. */
  au: number;
  /** Orbital period, Earth days. */
  periodDays: number;
  /** Sidereal rotation, hours (negative = retrograde). */
  rotationHours: number;
  moons: number;
  /** Mean surface temperature, °C. */
  tempC: number;
  gravity: string;
  type: string;
  blurb: string;
  detail: string;
  displayRadius: number;
  displayOrbit: number;
  orbitDays: number;
  phase: number;
  tilt?: number;
  ring?: boolean;
};

export const sun = {
  id: 'sun',
  name: 'The Sun',
  diameterKm: 1_392_700,
  massShare: '99.86%',
  surface: '5,500 °C',
  core: '15 million °C',
  blurb: 'A G-type main-sequence star, 4.6 billion years old, converting 600 million tonnes of hydrogen every second.',
};

export const planets: Planet[] = [
  {
    id: 'mercury',
    name: 'Mercury',
    nameShort: 'MERCURY',
    texture: '/textures/2k_mercury.jpg',
    color: '#b8b2a8',
    diameterKm: 4_879,
    au: 0.39,
    periodDays: 88,
    rotationHours: 1407.6,
    moons: 0,
    tempC: 167,
    gravity: '3.7 m/s²',
    type: 'Terrestrial',
    blurb: 'A cratered iron world with almost no atmosphere.',
    detail:
      'Mercury swings between −173 °C at night and 427 °C by day — the largest temperature range of any planet. Its iron core fills about 85% of its radius.',
    displayRadius: 0.13,
    displayOrbit: 4.2,
    orbitDays: 88,
    phase: 0.4,
  },
  {
    id: 'venus',
    name: 'Venus',
    nameShort: 'VENUS',
    texture: '/textures/2k_venus_surface.jpg',
    color: '#e6cfa4',
    diameterKm: 12_104,
    au: 0.72,
    periodDays: 224.7,
    rotationHours: -5832.5,
    moons: 0,
    tempC: 464,
    gravity: '8.9 m/s²',
    type: 'Terrestrial',
    blurb: 'Earth’s twin in size, and a runaway greenhouse.',
    detail:
      'A carbon-dioxide atmosphere 90 times heavier than Earth’s traps heat until the surface glows at 464 °C. Venus spins backwards, once every 243 Earth days.',
    displayRadius: 0.24,
    displayOrbit: 5.6,
    orbitDays: 225,
    phase: 2.1,
  },
  {
    id: 'earth',
    name: 'Earth',
    nameShort: 'EARTH',
    texture: '/textures/2k_earth_daymap.jpg',
    color: '#6fb6ff',
    diameterKm: 12_742,
    au: 1,
    periodDays: 365.25,
    rotationHours: 23.93,
    moons: 1,
    tempC: 15,
    gravity: '9.8 m/s²',
    type: 'Terrestrial',
    blurb: 'The only world with liquid surface water and life.',
    detail:
      'Earth’s magnetic field deflects the solar wind, and its atmosphere keeps the surface warm enough for oceans. The Moon stabilises its 23.4° tilt over long periods.',
    displayRadius: 0.26,
    displayOrbit: 7.2,
    orbitDays: 365,
    phase: 4.3,
  },
  {
    id: 'mars',
    name: 'Mars',
    nameShort: 'MARS',
    texture: '/textures/2k_mars.jpg',
    color: '#d08258',
    diameterKm: 6_779,
    au: 1.52,
    periodDays: 687,
    rotationHours: 24.62,
    moons: 2,
    tempC: -63,
    gravity: '3.7 m/s²',
    type: 'Terrestrial',
    blurb: 'A cold desert with the tallest volcano in the system.',
    detail:
      'Olympus Mons rises 21.9 km above the surrounding plain. Mars has a thin CO₂ atmosphere, polar ice caps and channels cut by water billions of years ago.',
    displayRadius: 0.18,
    displayOrbit: 9.3,
    orbitDays: 687,
    phase: 5.6,
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    nameShort: 'JUPITER',
    texture: '/textures/2k_jupiter.jpg',
    color: '#d8b48b',
    diameterKm: 139_820,
    au: 5.2,
    periodDays: 4332.6,
    rotationHours: 9.93,
    moons: 95,
    tempC: -110,
    gravity: '24.8 m/s²',
    type: 'Gas giant',
    blurb: 'More massive than every other planet combined.',
    detail:
      'Jupiter’s Great Red Spot is a storm wider than Earth that has lasted at least 190 years. Its gravity shapes the asteroid belt and shields the inner planets.',
    displayRadius: 0.8,
    displayOrbit: 13.2,
    orbitDays: 4333,
    phase: 1.2,
  },
  {
    id: 'saturn',
    name: 'Saturn',
    nameShort: 'SATURN',
    texture: '/textures/2k_saturn.jpg',
    color: '#e0cfa0',
    diameterKm: 116_460,
    au: 9.58,
    periodDays: 10_759,
    rotationHours: 10.66,
    moons: 274,
    tempC: -140,
    gravity: '10.4 m/s²',
    type: 'Gas giant',
    blurb: 'Rings of ice and rock, 280,000 km across.',
    detail:
      'Saturn’s rings are mostly water ice, from grains to house-sized blocks, and average only about 10 metres thick. Its density is lower than water.',
    displayRadius: 0.68,
    displayOrbit: 16.8,
    orbitDays: 10_759,
    phase: 3.4,
    tilt: 0.47,
    ring: true,
  },
  {
    id: 'uranus',
    name: 'Uranus',
    nameShort: 'URANUS',
    texture: '/textures/2k_uranus.jpg',
    color: '#a9dbe0',
    diameterKm: 50_724,
    au: 19.2,
    periodDays: 30_687,
    rotationHours: -17.24,
    moons: 28,
    tempC: -195,
    gravity: '8.7 m/s²',
    type: 'Ice giant',
    blurb: 'A tilted ice world that rolls along its orbit.',
    detail:
      'Uranus is tipped 98° on its side, probably by an ancient collision. Methane in its atmosphere absorbs red light and gives the planet its cyan colour.',
    displayRadius: 0.4,
    displayOrbit: 20.2,
    orbitDays: 30_687,
    phase: 0.8,
    tilt: 1.71,
  },
  {
    id: 'neptune',
    name: 'Neptune',
    nameShort: 'NEPTUNE',
    texture: '/textures/2k_neptune.jpg',
    color: '#6d8ce8',
    diameterKm: 49_244,
    au: 30.05,
    periodDays: 60_190,
    rotationHours: 16.11,
    moons: 16,
    tempC: -200,
    gravity: '11.2 m/s²',
    type: 'Ice giant',
    blurb: 'The windiest world we know.',
    detail:
      'Winds on Neptune reach 2,100 km/h. It was found by mathematics before it was seen: predictions from Uranus’s orbit led observers to it in 1846.',
    displayRadius: 0.38,
    displayOrbit: 23.4,
    orbitDays: 60_190,
    phase: 2.9,
  },
];

export const planetById = (id: string | null) => planets.find((p) => p.id === id);
