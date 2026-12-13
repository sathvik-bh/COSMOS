import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { sandboxCopy } from '../content';
import { makePreset, step, type GravityBody, type PresetId } from '../lib/gravity';
import { makeRandom } from '../lib/math';
import { useReveals } from '../hooks/useReveals';
import { useCosmos } from '../store';

const HALF_HEIGHT = 30;
const MAX_BODIES = 32;

const COLORS = ['#9cc7ff', '#ffd6a5', '#c3b5ff', '#8de8d0', '#ffb3c7', '#e8e2c9'];

type Drag = { from: { x: number; y: number }; to: { x: number; y: number } } | null;

/**
 * A real N-body sandbox on a 2D canvas. Physics lives in lib/gravity.ts so it
 * can be tested; this file only drains the clock, draws and takes input.
 */
export function GravitySandbox() {
  const ref = useReveals<HTMLElement>();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bodies = useRef<GravityBody[]>(makePreset('earth-moon'));
  const trails = useRef<Record<string, { x: number; y: number }[]>>({});
  const simTime = useRef(0);
  const drag = useRef<Drag>(null);
  const stars = useRef<{ x: number; y: number; r: number; a: number }[]>([]);

  const [preset, setPreset] = useState<PresetId>('earth-moon');
  const [paused, setPaused] = useState(() => useCosmos.getState().reduced);
  const [speed, setSpeed] = useState(1);
  const [mass, setMass] = useState(30);
  const [launch, setLaunch] = useState(4);
  const [showTrails, setShowTrails] = useState(true);
  const [stats, setStats] = useState({ count: 2, time: 0 });

  const pausedRef = useRef(paused);
  const speedRef = useRef(speed);
  const massRef = useRef(mass);
  const launchRef = useRef(launch);
  const trailsRef = useRef(showTrails);
  pausedRef.current = paused;
  speedRef.current = speed;
  massRef.current = mass;
  launchRef.current = launch;
  trailsRef.current = showTrails;

  const reset = (id: PresetId = preset) => {
    bodies.current = makePreset(id);
    trails.current = {};
    simTime.current = 0;
    setStats({ count: bodies.current.length, time: 0 });
  };

  const addBody = (x = (Math.random() - 0.5) * 30, y = (Math.random() - 0.5) * 24) => {
    if (bodies.current.length >= MAX_BODIES) return;
    const id = `m${Date.now()}${Math.round(Math.random() * 999)}`;
    const angle = Math.random() * Math.PI * 2;
    bodies.current.push({
      id,
      mass: massRef.current,
      x,
      y,
      vx: Math.cos(angle) * launchRef.current,
      vy: Math.sin(angle) * launchRef.current,
      color: COLORS[bodies.current.length % COLORS.length],
    });
    trails.current[id] = [];
    setStats((s) => ({ ...s, count: bodies.current.length }));
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;
    let last = performance.now();
    let trailClock = 0;
    let statClock = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const rand = makeRandom(17);
      stars.current = Array.from({ length: 110 }, () => ({
        x: rand(),
        y: rand(),
        r: rand() * 1.1 + 0.2,
        a: rand() * 0.35 + 0.05,
      }));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const project = (x: number, y: number, w: number, h: number) => {
      const halfWidth = HALF_HEIGHT * (w / h);
      return {
        x: w / 2 + (x / halfWidth) * (w / 2),
        y: h / 2 - (y / HALF_HEIGHT) * (h / 2),
      };
    };

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const dtReal = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (!pausedRef.current) {
        const sub = 4;
        const dt = 0.004 * speedRef.current;
        for (let i = 0; i < sub; i++) step(bodies.current, dt);
        simTime.current += dt * sub;
        trailClock += dtReal;
        if (trailClock > 0.03) {
          trailClock = 0;
          bodies.current.forEach((b) => {
            const t = trails.current[b.id] ?? (trails.current[b.id] = []);
            t.push({ x: b.x, y: b.y });
            if (t.length > 220) t.shift();
          });
        }
        statClock += dtReal;
        if (statClock > 0.2) {
          statClock = 0;
          setStats({ count: bodies.current.length, time: simTime.current });
        }
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Ground and a faint field grid.
      ctx.fillStyle = '#05070d';
      ctx.fillRect(0, 0, w, h);
      const glow = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.6);
      glow.addColorStop(0, 'rgba(30,52,86,0.35)');
      glow.addColorStop(1, 'rgba(5,7,13,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#dfe8ff';
      stars.current.forEach((s) => {
        ctx.globalAlpha = s.a;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      ctx.strokeStyle = 'rgba(255,255,255,0.045)';
      ctx.lineWidth = 1;
      [10, 20, 30].forEach((r) => {
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, (r / HALF_HEIGHT) * (h / 2), 0, Math.PI * 2);
        ctx.stroke();
      });

      // Trails.
      if (trailsRef.current) {
        bodies.current.forEach((b) => {
          const t = trails.current[b.id];
          if (!t || t.length < 2) return;
          ctx.beginPath();
          t.forEach((p, i) => {
            const s = project(p.x, p.y, w, h);
            if (i === 0) ctx.moveTo(s.x, s.y);
            else ctx.lineTo(s.x, s.y);
          });
          ctx.strokeStyle = b.color;
          ctx.globalAlpha = 0.32;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.globalAlpha = 1;
        });
      }

      // Bodies.
      bodies.current.forEach((b) => {
        const s = project(b.x, b.y, w, h);
        const radius = (0.55 + Math.cbrt(b.mass) * 0.22) * (h / (HALF_HEIGHT * 2));
        const halo = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, radius * 4.5);
        halo.addColorStop(0, `${b.color}66`);
        halo.addColorStop(0.4, `${b.color}22`);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(s.x, s.y, radius * 4.5, 0, Math.PI * 2);
        ctx.fill();

        const core = ctx.createRadialGradient(s.x - radius * 0.3, s.y - radius * 0.3, 0, s.x, s.y, radius);
        core.addColorStop(0, '#ffffff');
        core.addColorStop(0.35, b.color);
        core.addColorStop(1, '#0a0d16');
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(s.x, s.y, radius, 0, Math.PI * 2);
        ctx.fill();
      });

      // Launch arrow.
      if (drag.current) {
        const a = project(drag.current.from.x, drag.current.from.y, w, h);
        const b = project(drag.current.to.x, drag.current.to.y, w, h);
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(111,182,255,0.8)';
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#6fb6ff';
        ctx.beginPath();
        ctx.arc(a.x, a.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    raf = requestAnimationFrame(draw);

    const toWorld = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = 1 - ((e.clientY - rect.top) / rect.height) * 2;
      return { x: x * HALF_HEIGHT * (rect.width / rect.height), y: y * HALF_HEIGHT };
    };

    const onDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      const p = toWorld(e);
      drag.current = { from: p, to: p };
    };
    const onMove = (e: PointerEvent) => {
      if (!drag.current) return;
      drag.current.to = toWorld(e);
    };
    const onUp = () => {
      const d = drag.current;
      drag.current = null;
      if (!d) return;
      const vx = (d.from.x - d.to.x) * 0.14;
      const vy = (d.from.y - d.to.y) * 0.14;
      const id = `d${Date.now()}`;
      if (bodies.current.length >= MAX_BODIES) return;
      bodies.current.push({
        id,
        mass: massRef.current,
        x: d.from.x,
        y: d.from.y,
        vx,
        vy,
        color: COLORS[bodies.current.length % COLORS.length],
      });
      trails.current[id] = [];
      setStats((s) => ({ ...s, count: bodies.current.length }));
    };
    const onLeave = () => {
      drag.current = null;
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onLeave);
    canvas.addEventListener('pointerleave', onLeave);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onLeave);
      canvas.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <section
      id="sandbox"
      ref={ref}
      aria-labelledby="sandbox-title"
      className="relative z-10 bg-void px-5 pt-24 pb-32 sm:px-8 md:px-[6vw] md:py-32"
    >
      <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
        <div className="lg:pt-6">
          <p className="mono text-ion" data-reveal>
            {sandboxCopy.kicker}
          </p>
          <h2
            id="sandbox-title"
            data-reveal
            style={{ transitionDelay: '80ms' }}
            className="mt-4 font-display text-[clamp(1.7rem,3.4vw,3rem)] leading-[1.08] text-white"
          >
            {sandboxCopy.title}
          </h2>
          <p data-reveal style={{ transitionDelay: '160ms' }} className="mt-5 max-w-[30rem] text-body text-haze/70">
            {sandboxCopy.body}
          </p>

          <div data-reveal style={{ transitionDelay: '220ms' }} className="mt-8 flex flex-wrap gap-1.5">
            {sandboxCopy.presets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPreset(p.id);
                  reset(p.id);
                }}
                aria-pressed={preset === p.id}
                className={`rounded-full px-3 py-2 font-mono text-[0.55rem] tracking-[0.12em] uppercase transition-colors ${
                  preset === p.id
                    ? 'bg-ion text-void'
                    : 'border border-white/15 text-dust hover:border-white/40 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <p className="mono mt-6 text-[0.5rem] leading-relaxed text-dust/45">
            RK4 · G = 1 · dt = 0.004 · softening 0.35
          </p>
        </div>

        <div data-reveal className="relative">
          <div className="panel relative overflow-hidden rounded-[6px] p-0">
            <canvas
              ref={canvasRef}
              className="block aspect-[4/3] w-full cursor-crosshair touch-none select-none"
              aria-label="Gravity simulation field. Drag to launch a body with velocity."
              role="img"
            />
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-3">
              <span className="mono rounded-[3px] bg-void/60 px-2 py-1 text-[0.5rem] text-haze/80 backdrop-blur-sm">
                Bodies <span className="text-ion tabular">{stats.count}</span>
              </span>
              <span className="mono rounded-[3px] bg-void/60 px-2 py-1 text-[0.5rem] text-dust/80 backdrop-blur-sm tabular">
                t {stats.time.toFixed(2)}
              </span>
            </div>
            <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center font-mono text-[0.5rem] tracking-[0.14em] text-dust/60 uppercase">
              {sandboxCopy.hint}
            </p>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="panel p-3">
              <p className="mono text-[0.5rem] text-dust/60">New body mass</p>
              <div className="mt-2 flex items-center gap-3">
                <input
                  type="range"
                  min={1}
                  max={400}
                  value={mass}
                  onChange={(e) => setMass(Number(e.target.value))}
                  aria-label="New body mass"
                  className="h-1 w-full accent-ion"
                />
                <span className="font-mono text-[0.65rem] text-white tabular">{mass}</span>
              </div>
              <p className="mono mt-2 text-[0.5rem] text-dust/60">Launch speed</p>
              <div className="mt-2 flex items-center gap-3">
                <input
                  type="range"
                  min={0.5}
                  max={12}
                  step={0.5}
                  value={launch}
                  onChange={(e) => setLaunch(Number(e.target.value))}
                  aria-label="Launch speed"
                  className="h-1 w-full accent-ion"
                />
                <span className="font-mono text-[0.65rem] text-white tabular">{launch.toFixed(1)}</span>
              </div>
            </div>

            <div className="panel grid grid-cols-2 gap-1.5 p-3">
              <button
                type="button"
                onClick={() => setPaused((v) => !v)}
                aria-pressed={paused}
                className="flex items-center justify-center gap-1.5 rounded-[3px] bg-white/10 px-2 py-2 font-mono text-[0.5rem] tracking-[0.1em] text-white uppercase transition-colors hover:bg-white/20"
              >
                {paused ? <Play className="size-3" /> : <Pause className="size-3" />}
                {paused ? 'Resume' : 'Pause'}
              </button>
              <button
                type="button"
                onClick={() => reset()}
                className="flex items-center justify-center gap-1.5 rounded-[3px] bg-white/10 px-2 py-2 font-mono text-[0.5rem] tracking-[0.1em] text-white uppercase transition-colors hover:bg-white/20"
              >
                <RotateCcw className="size-3" /> Reset
              </button>
              <button
                type="button"
                onClick={() => addBody()}
                className="flex items-center justify-center gap-1.5 rounded-[3px] border border-white/15 px-2 py-2 font-mono text-[0.5rem] tracking-[0.1em] text-dust uppercase transition-colors hover:border-white/40 hover:text-white"
              >
                <Plus className="size-3" /> Add body
              </button>
              <button
                type="button"
                onClick={() => {
                  bodies.current = bodies.current.slice(0, 1);
                  trails.current = {};
                  setStats((s) => ({ ...s, count: 1 }));
                }}
                className="flex items-center justify-center gap-1.5 rounded-[3px] border border-white/15 px-2 py-2 font-mono text-[0.5rem] tracking-[0.1em] text-dust uppercase transition-colors hover:border-white/40 hover:text-white"
              >
                <Trash2 className="size-3" /> Clear
              </button>
              <button
                type="button"
                onClick={() => setShowTrails((v) => !v)}
                aria-pressed={showTrails}
                className={`col-span-2 rounded-[3px] px-2 py-1.5 font-mono text-[0.5rem] tracking-[0.1em] uppercase transition-colors ${
                  showTrails ? 'bg-white/10 text-white' : 'text-dust hover:text-white'
                }`}
              >
                Orbital trails {showTrails ? 'on' : 'off'}
              </button>
              <label className="col-span-2 mt-1 flex items-center gap-3">
                <span className="mono shrink-0 text-[0.5rem] text-dust/60">Speed</span>
                <input
                  type="range"
                  min={0.1}
                  max={3}
                  step={0.1}
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  aria-label="Simulation speed"
                  className="h-1 w-full accent-ion"
                />
                <span className="font-mono text-[0.6rem] text-white tabular">{speed.toFixed(1)}×</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
