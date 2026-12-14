/**
 * Procedural ambient audio with the Web Audio API. No files are loaded, so
 * everything here is generated at runtime and licensed with the project.
 * Audio never starts before a user gesture, and it is muted by default.
 * Airless bodies never get an external wind loop: only suit-borne sound.
 */

type Nodes = {
  ctx: AudioContext;
  master: GainNode;
  droneGain: GainNode;
  noiseGain: GainNode;
  windGain: GainNode;
  engineGain: GainNode;
  engineOsc: OscillatorNode;
  engineFilter: BiquadFilterNode;
};

let nodes: Nodes | null = null;
let started = false;
let muted = true;
let volume = 0.5;

function createNoise(ctx: AudioContext) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.5;
  }
  return buffer;
}

function build() {
  if (nodes) return nodes;
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();

  const master = ctx.createGain();
  master.gain.value = muted ? 0 : volume * 0.5;
  master.connect(ctx.destination);

  const droneGain = ctx.createGain();
  droneGain.gain.value = 0.32;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  filter.Q.value = 0.8;
  droneGain.connect(filter).connect(master);

  // Two detuned low oscillators, slowly breathing.
  [55, 82.5, 110.3].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = i === 2 ? 'triangle' : 'sine';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = i === 2 ? 0.06 : 0.22;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.035 + i * 0.017;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = i === 2 ? 0.03 : 0.1;
    lfo.connect(lfoGain).connect(g.gain);
    osc.connect(g).connect(droneGain);
    osc.start();
    lfo.start();
  });

  const noiseBuffer = createNoise(ctx);
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;
  noise.loop = true;
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  noiseFilter.frequency.value = 620;
  noiseFilter.Q.value = 0.5;
  const noiseGain = ctx.createGain();
  noiseGain.gain.value = 0.05;
  noise.connect(noiseFilter).connect(noiseGain).connect(master);
  noise.start();

  // Atmospheric wind loop. Starts silent.
  const wind = ctx.createBufferSource();
  wind.buffer = noiseBuffer;
  wind.loop = true;
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = 'lowpass';
  windFilter.frequency.value = 480;
  const windGain = ctx.createGain();
  windGain.gain.value = 0;
  wind.connect(windFilter).connect(windGain).connect(master);
  wind.start();

  // Rover motor: a low oscillator plus a soft filtered saw.
  const engineOsc = ctx.createOscillator();
  engineOsc.type = 'sawtooth';
  engineOsc.frequency.value = 42;
  const engineFilter = ctx.createBiquadFilter();
  engineFilter.type = 'lowpass';
  engineFilter.frequency.value = 320;
  const engineGain = ctx.createGain();
  engineGain.gain.value = 0;
  engineOsc.connect(engineFilter).connect(engineGain).connect(master);
  engineOsc.start();

  nodes = { ctx, master, droneGain, noiseGain, windGain, engineGain, engineOsc, engineFilter };
  return nodes;
}

function burst(freq: number, q: number, gainValue: number, duration: number, type: BiquadFilterType = 'bandpass') {
  if (!nodes || muted) return;
  const { ctx, master } = nodes;
  const src = ctx.createBufferSource();
  src.buffer = createNoise(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const gain = ctx.createGain();
  src.connect(filter).connect(gain).connect(master);
  const t = ctx.currentTime;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(gainValue, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  src.start(t);
  src.stop(t + duration + 0.02);
}

export const audio = {
  async start() {
    if (typeof window === 'undefined') return;
    const n = build();
    if (!n) return;
    if (n.ctx.state === 'suspended') await n.ctx.resume();
    started = true;
  },
  setMuted(next: boolean) {
    muted = next;
    if (!nodes) {
      if (!next) void this.start();
      return;
    }
    nodes.master.gain.cancelScheduledValues(nodes.ctx.currentTime);
    nodes.master.gain.linearRampToValueAtTime(
      next ? 0 : volume * 0.5,
      nodes.ctx.currentTime + 0.4,
    );
    if (!next) void nodes.ctx.resume();
  },
  setVolume(v: number) {
    volume = v;
    if (!nodes || muted) return;
    nodes.master.gain.linearRampToValueAtTime(v * 0.5, nodes.ctx.currentTime + 0.15);
  },
  /** A short, quiet UI tone. */
  blip(freq = 520) {
    if (!nodes || muted) return;
    const { ctx, master } = nodes;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.value = 0;
    osc.connect(gain).connect(master);
    const t = ctx.currentTime;
    gain.gain.linearRampToValueAtTime(0.05, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    osc.start(t);
    osc.stop(t + 0.3);
  },
  /** A filtered sweep used at chapter changes. */
  whoosh() {
    if (!nodes || muted) return;
    burst(1400, 1.2, 0.16, 1.4);
  },
  /** Atmospheric wind. Airless bodies call this with false. */
  setAmbientWind(on: boolean, strength = 0.35) {
    if (!nodes) return;
    const t = nodes.ctx.currentTime;
    nodes.windGain.gain.cancelScheduledValues(t);
    nodes.windGain.gain.linearRampToValueAtTime(on ? strength * 0.12 : 0, t + 1.2);
  },
  /** Rover engine. `speed` is 0–1. */
  setRoverEngine(on: boolean, speed = 0) {
    if (!nodes) return;
    const t = nodes.ctx.currentTime;
    nodes.engineGain.gain.cancelScheduledValues(t);
    nodes.engineGain.gain.linearRampToValueAtTime(on ? 0.05 + speed * 0.08 : 0, t + 0.15);
    nodes.engineOsc.frequency.cancelScheduledValues(t);
    nodes.engineOsc.frequency.linearRampToValueAtTime(38 + speed * 46, t + 0.15);
    nodes.engineFilter.frequency.linearRampToValueAtTime(220 + speed * 420, t + 0.15);
  },
  footstep(surface: 'dust' | 'rock' | 'ice' | 'haze' = 'dust') {
    if (!nodes || muted) return;
    const freq = surface === 'ice' ? 2100 : surface === 'rock' ? 900 : 420;
    burst(freq, 1.4, 0.06, 0.09);
    if (surface !== 'ice') burst(120, 1, 0.03, 0.12, 'lowpass');
  },
  scanner() {
    if (!nodes || muted) return;
    this.blip(880);
    window.setTimeout(() => this.blip(1320), 110);
  },
  landingThruster() {
    if (!nodes || muted) return;
    burst(180, 0.7, 0.2, 1.6, 'lowpass');
  },
  touchdown() {
    if (!nodes || muted) return;
    burst(70, 0.8, 0.28, 0.7, 'lowpass');
  },
  impact() {
    if (!nodes || muted) return;
    burst(90, 0.9, 0.18, 0.35, 'lowpass');
  },
  get running() {
    return started;
  },
};
