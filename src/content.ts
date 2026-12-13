/**
 * Every word in the experience. Scientific figures are rounded and sourced
 * in ASSETS.md; the sources are NASA Solar System Exploration, NASA Science
 * and ESA. Visual scale in the 3D scenes is compressed and labelled as such.
 */

export type Chapter = {
  id: string;
  index: number;
  kicker: string;
  title: string;
  accentWord?: string;
  body: string;
  facts: { label: string; value: string }[];
  note?: string;
};

export const hero = {
  wordmark: 'COSMOS',
  subtitle: 'Beyond the Observable Universe',
  lead: 'A scroll-driven journey from the ground under your feet to the furthest light we can see.',
  begin: 'Begin Exploration',
  skip: 'Skip introduction',
  scroll: 'Scroll to travel',
  readout: ['SOL · 0.00001581 ly', 'EARTH · 1 AU', 'EPOCH 2026.95'],
};

export const chapters: Chapter[] = [
  {
    id: 'earth',
    index: 0,
    kicker: 'Chapter 01 · Home',
    title: 'A thin blue shell of air.',
    body: 'Earth is the only world we know that holds liquid water on its surface and life in its air. Its axis is tilted 23.4°, and that tilt gives us the seasons. One moon keeps the tilt steady and the tides moving.',
    facts: [
      { label: 'Diameter', value: '12,742 km' },
      { label: 'Mean distance', value: '149.6M km · 1 AU' },
      { label: 'Day', value: '23h 56m' },
      { label: 'Satellites', value: '1 · the Moon' },
    ],
    note: 'Clouds and night lights are shown brighter than life for legibility.',
  },
  {
    id: 'solar-system',
    index: 1,
    kicker: 'Chapter 02 · The neighbourhood',
    title: 'One star, eight worlds.',
    body: 'The Sun holds 99.86% of the mass of the solar system. The four inner worlds are rock and metal; the four outer worlds are gas and ice. Between them, a belt of asteroids orbits in silence.',
    facts: [
      { label: 'Age', value: '4.6 billion years' },
      { label: 'Planets', value: '8 confirmed' },
      { label: 'Asteroid belt', value: '2.2–3.2 AU' },
      { label: 'Heliopause', value: '~120 AU' },
    ],
    note: 'Planet sizes and orbits are compressed. Switch to relative scale in the explorer.',
  },
  {
    id: 'milky-way',
    index: 2,
    kicker: 'Chapter 03 · The galaxy',
    title: 'A city of a hundred billion suns.',
    body: 'The Milky Way is a barred spiral, roughly 100,000 light years across. The Sun sits about 26,000 light years from the centre, on the inner edge of the Orion Arm. One lap takes about 230 million years.',
    facts: [
      { label: 'Diameter', value: '~100,000 ly' },
      { label: 'Stars', value: '100–400 billion' },
      { label: 'Sun’s orbit', value: '~230M years' },
      { label: 'Centre', value: 'Sgr A* · 4.3M M☉' },
    ],
    note: 'Star positions are artistic. Proportions follow measured structure, not a photo.',
  },
  {
    id: 'nebulae',
    index: 3,
    kicker: 'Chapter 04 · Stellar nurseries',
    title: 'Where the next stars are made.',
    body: 'Nebulae are cold clouds of hydrogen and dust. Gravity pulls dense knots inward until fusion begins. The Orion Nebula, 1,344 light years away, is making stars right now — and its dust hides the newborn suns.',
    facts: [
      { label: 'Orion Nebula', value: '1,344 ly' },
      { label: 'Eagle Nebula', value: '~6,500 ly' },
      { label: 'Typical density', value: '100–10,000 atoms/cm³' },
      { label: 'Main ingredient', value: 'Hydrogen' },
    ],
    note: 'The clouds are a shader approximation of emission and reflection nebulae.',
  },
  {
    id: 'black-holes',
    index: 4,
    kicker: 'Chapter 05 · The horizon',
    title: 'Light stops here.',
    body: 'A black hole is not a hole. It is a region where mass is packed so tightly that the escape velocity exceeds the speed of light. The boundary is the event horizon. Outside it, gas spirals in and glows before it crosses.',
    facts: [
      { label: 'Sgr A* mass', value: '4.3M Suns' },
      { label: 'M87* mass', value: '6.5B Suns' },
      { label: 'M87* distance', value: '~55M ly' },
      { label: 'Horizon (1 M☉)', value: '~2.95 km' },
    ],
    note: 'Artistic approximation. The lensing is a screen-space distortion, not a ray-traced geodesic solution. The first real image of a horizon was released by the EHT in 2019.',
  },
  {
    id: 'frontier',
    index: 5,
    kicker: 'Chapter 06 · The frontier',
    title: 'The edge is a horizon, not a wall.',
    body: 'We can see 13.8 billion years back, to the first light. Because space has expanded since then, that light now reaches us from 46.5 billion light years away in every direction. Beyond it is more universe — we simply cannot see it.',
    facts: [
      { label: 'Observable diameter', value: '~93B ly' },
      { label: 'Age', value: '13.8B years' },
      { label: 'Galaxies (est.)', value: '~2 trillion' },
      { label: 'Expansion rate', value: '~70 km/s/Mpc' },
    ],
    note: 'Distances beyond the observable universe are inference, not observation.',
  },
];

export const hotspots = [
  {
    id: 'atmosphere',
    title: 'The atmosphere',
    body: 'A shell of nitrogen and oxygen, half of its mass below 5.6 km. It scatters blue light and holds the heat that keeps the oceans liquid.',
  },
  {
    id: 'oceans',
    title: 'The oceans',
    body: '71% of the surface, 96.5% of Earth’s water. The Pacific alone covers more area than all land combined.',
  },
  {
    id: 'moon',
    title: 'The Moon',
    body: '384,400 km away, drifting 3.8 cm further each year. Its gravity raises the tides and steadies Earth’s axial tilt.',
  },
];

export const sandboxCopy = {
  kicker: 'Interactive · Gravity',
  title: 'Build a solar system.',
  body: 'Every motion here comes from Newton’s law of gravity, integrated with fourth-order Runge–Kutta at a small time step. Nothing is prerecorded. Drag on the field to throw a body, or start from a preset.',
  hint: 'Drag to launch · press reset to start again',
  presets: [
    { id: 'earth-moon', label: 'Earth + Moon' },
    { id: 'binary', label: 'Binary star' },
    { id: 'three-body', label: 'Three-body' },
    { id: 'planet-star', label: 'Planet + star' },
  ] as const,
};

export const scaleCopy = {
  kicker: 'Interactive · Scale',
  title: 'The universe is mostly empty.',
  body: 'Sizes are logarithmic, because linear scale fails immediately: the Sun is 109 Earths wide, and the next star is 270,000 Suns away. Each step multiplies the previous one.',
};

export const closing = {
  kicker: 'End of transmission',
  title: 'You have reached the limit of the map.',
  body: 'Everything you just travelled through sits inside one observable patch of a universe that may be far larger. The instruments are still running.',
  ctaHome: 'Return to the beginning',
  ctaScale: 'Open the scale explorer',
  ctaSandbox: 'Build a solar system',
};

export const credits = {
  line: 'COSMOS is an educational visualisation. Scientific figures: NASA, ESA, IAU.',
  built: 'Textures: Solar System Scope (CC BY 4.0). Built with React, Three.js, GSAP and Lenis.',
  back: 'Back to the top',
};

export const explorerCopy = {
  kicker: 'Solar system explorer',
  title: 'Take the controls.',
  body: 'Drag to orbit, scroll to zoom. Select a world to read its file.',
  mode: 'Scale model',
  reset: 'Reset camera',
  orbits: 'Orbits',
  paused: 'Paused',
  playing: 'Orbiting',
};
