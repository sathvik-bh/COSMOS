export type Sample = {
  id: string;
  name: string;
  material: string;
  position: [number, number, number];
  collected: boolean;
};

export type SampleAnalysis = {
  material: string;
  composition: string;
  significance: string;
  body: string;
};

export const MATERIALS: Record<string, string> = {
  regolith: 'Fine-grained surface dust (simulated)',
  basalt: 'Volcanic rock (simulated)',
  ice: 'Water ice (simulated)',
  silicate: 'Silicate mineral (simulated)',
  hydrocarbon: 'Hydrocarbon deposit (simulated)',
  salt: 'Hydrated salt (simulated)',
};

export const MATERIAL_DETAILS: Record<string, { composition: string; significance: string }> = {
  regolith: {
    composition: 'Broken rock, glassy fragments and dust',
    significance: 'Lunar dust is abrasive and carries a record of solar wind.',
  },
  basalt: {
    composition: 'Iron- and magnesium-rich volcanic rock',
    significance: 'Basalt shows where lava once flowed across the surface.',
  },
  ice: {
    composition: 'Water ice with trapped gas and dust',
    significance: 'Ice can preserve ancient material and may host organic chemistry.',
  },
  silicate: {
    composition: 'Silicate minerals with metal grains',
    significance: 'Silicates make up most rocky planetary crusts.',
  },
  hydrocarbon: {
    composition: 'Complex organic molecules and methane products',
    significance: 'Organic chemistry on Titan may resemble early-Earth chemistry.',
  },
  salt: {
    composition: 'Salts and minerals from a subsurface ocean',
    significance: 'Salt stains on Europa may come from the ocean below the ice.',
  },
};

export function classifyMaterial(body: string, y: number): string {
  if (body === 'europa') return y < 0.5 ? 'salt' : 'ice';
  if (body === 'titan') return y < 0 ? 'hydrocarbon' : 'ice';
  if (body === 'mars') return 'basalt';
  if (body === 'mercury') return 'silicate';
  return 'regolith';
}

export function sampleName(body: string, idx: number): string {
  const prefixes: Record<string, string> = {
    moon: 'Lunar',
    mars: 'Martian',
    mercury: 'Mercurian',
    titan: 'Titanian',
    europa: 'Europan',
  };
  return `${prefixes[body] ?? 'Planetary'} Sample ${idx + 1}`;
}

export function analyzeSample(body: string, material: string): SampleAnalysis {
  const detail = MATERIAL_DETAILS[material] ?? MATERIAL_DETAILS.regolith;
  const bodyNames: Record<string, string> = {
    moon: 'The Moon',
    mars: 'Mars',
    mercury: 'Mercury',
    titan: 'Titan',
    europa: 'Europa',
  };
  return {
    material,
    composition: detail.composition,
    significance: detail.significance,
    body: bodyNames[body] ?? body,
  };
}

export type BodyReading = { label: string; value: string };

export function readingsFor(body: string, gravity: number): BodyReading[] {
  const env: Record<string, BodyReading[]> = {
    moon: [
      { label: 'Surface gravity', value: `${gravity} m/s²` },
      { label: 'Atmosphere', value: 'None (vacuum)' },
      { label: 'Daylight', value: 'Sharp, unfiltered' },
      { label: 'Dust hazard', value: 'High (abrasive)' },
    ],
    mars: [
      { label: 'Surface gravity', value: `${gravity} m/s²` },
      { label: 'Atmosphere', value: 'Thin CO₂, dusty' },
      { label: 'Daylight', value: 'Warm, hazy' },
      { label: 'Wind', value: 'Dust-lifting gusts' },
    ],
    mercury: [
      { label: 'Surface gravity', value: `${gravity} m/s²` },
      { label: 'Atmosphere', value: 'None (vacuum)' },
      { label: 'Daylight', value: 'Extreme, unfiltered' },
      { label: 'Dust hazard', value: 'Moderate' },
    ],
    titan: [
      { label: 'Surface gravity', value: `${gravity} m/s²` },
      { label: 'Atmosphere', value: 'Thick nitrogen, organic haze' },
      { label: 'Daylight', value: 'Dim, orange' },
      { label: 'Wind', value: 'Light methane haze' },
    ],
    europa: [
      { label: 'Surface gravity', value: `${gravity} m/s²` },
      { label: 'Atmosphere', value: 'Trace oxygen' },
      { label: 'Daylight', value: 'Cold, distant sun' },
      { label: 'Radiation', value: 'High near Jupiter' },
    ],
  };
  return env[body] ?? env.moon;
}
