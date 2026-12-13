/**
 * Procedural ambient audio with the Web Audio API. No files are loaded, so
 * everything here is generated at runtime and licensed with the project.
 * Audio never starts before a user gesture, and it is muted by default.
 */

type Nodes = {
  ctx: AudioContext;
  master: GainNode;
  droneGain: GainNode;
  noiseGain: GainNode;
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

  const noise = ctx.createBufferSource();
  noise.buffer = createNoise(ctx);
  noise.loop = true;
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  noiseFilter.frequency.value = 620;
  noiseFilter.Q.value = 0.5;
  const noiseGain = ctx.createGain();
  noiseGain.gain.value = 0.05;
  noise.connect(noiseFilter).connect(noiseGain).connect(master);
  noise.start();

  nodes = { ctx, master, droneGain, noiseGain };
  return nodes;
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
    const { ctx, master } = nodes;
    const src = ctx.createBufferSource();
    src.buffer = createNoise(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.2;
    const gain = ctx.createGain();
    src.connect(filter).connect(gain).connect(master);
    const t = ctx.currentTime;
    filter.frequency.setValueAtTime(180, t);
    filter.frequency.exponentialRampToValueAtTime(2600, t + 0.5);
    filter.frequency.exponentialRampToValueAtTime(240, t + 1.3);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.16, t + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    src.start(t);
    src.stop(t + 1.6);
  },
  get running() {
    return started;
  },
};
