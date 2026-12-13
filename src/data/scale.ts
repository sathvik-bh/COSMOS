/**
 * The universe scale ladder. Sizes are characteristic diameters in metres,
 * from a human body to the observable universe. Values are rounded and
 * sourced in ASSETS.md.
 */

export type ScaleStep = {
  id: string;
  name: string;
  sizeM: number;
  sizeLabel: string;
  compare: string;
  body: string;
};

export const scaleSteps: ScaleStep[] = [
  {
    id: 'human',
    name: 'Human',
    sizeM: 1.7,
    sizeLabel: '1.7 m',
    compare: 'One person, standing.',
    body: 'Every measurement below starts with a body you can see across a room.',
  },
  {
    id: 'earth',
    name: 'Earth',
    sizeM: 12_742_000,
    sizeLabel: '12,742 km',
    compare: '7.5 million people tall.',
    body: 'The planet’s diameter. Light crosses it in 42 milliseconds.',
  },
  {
    id: 'moon',
    name: 'The Moon',
    sizeM: 3_474_800,
    sizeLabel: '3,475 km',
    compare: 'About a quarter of Earth wide.',
    body: 'The Moon is 30 Earth diameters away — 384,400 km, or 1.3 light seconds.',
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    sizeM: 139_820_000,
    sizeLabel: '139,820 km',
    compare: '11 Earths across.',
    body: 'A gas giant with a volume that could hold 1,321 Earths.',
  },
  {
    id: 'sun',
    name: 'The Sun',
    sizeM: 1_392_700_000,
    sizeLabel: '1.39 million km',
    compare: '109 Earths across.',
    body: 'Light takes 8 minutes 20 seconds to reach Earth from its surface.',
  },
  {
    id: 'solar-system',
    name: 'The solar system',
    sizeM: 3.6e13,
    sizeLabel: '~7.2 × 10¹³ m',
    compare: 'About 120 AU to the heliopause.',
    body: 'The bubble of solar wind ends around 120 AU out. Voyager 1 crossed it in 2012.',
  },
  {
    id: 'nearby-stars',
    name: 'Nearby stars',
    sizeM: 4.0e16,
    sizeLabel: '4.24 light years',
    compare: 'Proxima Centauri, the nearest star.',
    body: 'At 4.24 ly, Proxima is 270,000 times farther than the Sun.',
  },
  {
    id: 'milky-way',
    name: 'The Milky Way',
    sizeM: 9.5e20,
    sizeLabel: '~100,000 light years',
    compare: '24 million times the Proxima distance.',
    body: 'A barred spiral with a 4.3-million-solar-mass black hole at its centre.',
  },
  {
    id: 'clusters',
    name: 'Galaxy clusters',
    sizeM: 1.4e23,
    sizeLabel: '~15 million light years',
    compare: 'The Virgo Cluster, our local cluster.',
    body: 'Clusters hold hundreds to thousands of galaxies in a hot gas envelope.',
  },
  {
    id: 'observable',
    name: 'Observable universe',
    sizeM: 8.8e26,
    sizeLabel: '~93 billion light years',
    compare: 'A sphere around Earth, 46.5 billion ly in radius.',
    body: 'The limit of what light has had time to reach us. Space beyond it likely continues.',
  },
];

export const scaleMin = scaleSteps[0].sizeM;
export const scaleMax = scaleSteps[scaleSteps.length - 1].sizeM;

export const formatScientific = (n: number) => {
  const exp = Math.floor(Math.log10(n));
  const mantissa = n / 10 ** exp;
  return `${mantissa.toFixed(1)} × 10^${exp}`;
};
