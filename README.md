# COSMOS — Beyond the Observable Universe (V1.4.1)

An interactive, scroll-driven 3D journey from Earth to the edge of the observable
universe. Built with React, TypeScript, Three.js (React Three Fiber), GSAP
ScrollTrigger, Lenis and procedural Web Audio.

The experience has no login, no backend and no paid API. Everything runs in the
browser.

## Local development

```bash
npm install
npm run dev          # http://127.0.0.1:5173
```

Node 20 or newer is recommended (built and tested on Node 24).

## Production build

```bash
npm run build        # tsc --noEmit && vite build -> dist/
npm run preview      # serve dist/ on http://127.0.0.1:5173
```

## Screenshots

Three checked shots are in `screenshots/`: the opening on desktop, the solar
explorer on desktop, and Earth on a phone.

## Tests and checks

```bash
npm run lint         # TypeScript, no emit
npm test             # Vitest: gravity integrator, scroll math, scale data
npm run test:e2e     # build, serve dist/, run the Playwright smoke test
```

The Playwright test needs Chromium once: `npx playwright install chromium`. It
builds the site, starts `vite preview` on port 4173, skips the intro, visits all
six chapters, opens the solar explorer, and fails on any console error, page
error or missing chapter heading. Traces and screenshots of a failure go to
`test-results/`.

### Checks run (13 December 2026)

| Check | Result |
| --- | --- |
| `npm run lint` (tsc, strict) | pass, no errors |
| `npm test` (Vitest) | 10 tests, 2 files, all pass |
| `npm run build` | pass; app 179 kB (58 kB gzip), three.js chunk 1,157 kB (323 kB gzip) |
| Production preview (`npm run preview`) | served and loaded |
| Browser pass, Chrome 1440×900 and 390×844 | no console errors, no page errors, no failed requests, no sideways scroll |
| Chapter checkpoints | intro, all six chapters, explorer, info sheet, sandbox, scale, closing captured and viewed |
| Reduced motion pass | sections stay visible; smoothing, drift and warp are off |
| Interactions | number keys, nav, info + Escape, quality, free camera, orbit toggle, relative scale, size comparison, sandbox drag + presets, scale steps |

Frame rate on a real GPU was **not** measured. The automated browser used
software WebGL (SwiftShader) and reported about 13 fps, which says nothing
about a real graphics card. The quality tiers and particle budgets are the
levers if a device struggles; auto mode uses the measured frame rate.

## Server-side camelRun agent check

`scripts/camelrun-agent.ts` checks a Claude Managed Agents session against camelRun
(`https://run.camelai.com/anthropic`, beta `managed-agents-2026-04-01`). It creates a
cloud environment, an agent and a session, requires an `agent.message` and a clean
idle for the first message, then sends a follow-up in the same session. It is
server-side only: the browser build never imports it.

```bash
CAMELRUN_API_KEY=cr_live_...   # camelRun tenant key, never commit it
npm run camelrun:check         # Node 22.18+ or 24: runs the TypeScript file directly
```

Set `CAMELRUN_MODEL` to ask for another model; the default is `claude-sonnet-5-5`.

`CAMELRUN_API_KEY` is declared, empty, in `.env.example`. Without it the script
stops with a message and makes no request.

## Deployment

The output is a static site in `dist/`. No server code, no redirects required
(all navigation is in-page anchors).

### Cloudflare Pages

1. Push the repository to GitHub/GitLab (only with the owner's permission).
2. In Cloudflare Pages, create a project and connect the repository.
3. Build command: `npm run build`. Build output directory: `dist`.
4. Node version: 20 or newer (set `NODE_VERSION=20` if needed).
5. Deploy. Every push builds a preview.

Without Git, you can upload with Wrangler:

```bash
npx wrangler pages deploy dist --project-name cosmos
```

### Netlify

Drag and drop the `dist` folder into Netlify, or connect the repository with:

- Build command: `npm run build`
- Publish directory: `dist`
- Node version: 20 or newer

A `netlify.toml` is included with those settings.

## What is new in V1.1

- Responsive module navigation (Cosmic Journey, Solar System Explorer, Cosmic Laboratory, Space Encyclopedia, Settings).
- Refined planetary lighting, Saturn rings, Sun corona and star fields.
- Improved UI contrast, tooltips and tablet layouts.
- Lazy-loaded below-the-fold sections and geometry disposal.

## What is in it

### Opening

A distant spiral galaxy comes into focus behind the COSMOS wordmark. **Begin
Exploration** runs a hyperspace flash and reveals the journey; **Skip
introduction** goes straight in. Audio starts only from that click and can be
muted at any time.

### The journey (six scroll chapters)

| Chapter | Scene | Interaction |
| --- | --- | --- |
| 01 Earth | Rotating Earth, clouds, atmosphere rim, orbiting Moon, day/night lighting | Two hotspots on the globe and one on the Moon open science notes |
| 02 Solar system | Sun, eight planets, orbits, Saturn's rings, instanced asteroid belt | Select planets, pause, change speed, toggle orbits, artistic/relative scale, free camera |
| 03 Milky Way | 16,000-point spiral with a glowing core | Camera travels through the arms as you scroll |
| 04 Nebulae | 30 volumetric-style shader clouds, dust, newborn stars | Slow cinematic drift; reduced motion stops it |
| 05 Black holes | Accretion disk shader, photon ring, screen-space lensing of the star field | Camera moves to the horizon |
| 06 Cosmic frontier | Distant galaxies, galaxy clusters, cosmic web filaments | Pull-back to the closing sequence |

### Interactive systems

- **Solar system explorer** — free orbit camera (drag, scroll/pinch zoom),
  planet selection with camera flights, planet data sheet, size comparison per
  planet, orbit lines, pause/resume, speed, reset camera, artistic vs relative
  scale. Reachable from the HUD, the chapter 02 dock, or `E`.
- **Gravity sandbox** — a real N-body simulation (RK4, `src/lib/gravity.ts`).
  Drag on the field to launch a body, or add one. Presets: Earth + Moon, binary
  star, three-body, planet and star. Mass, launch speed, simulation speed,
  pause, reset and trails.
- **Universe scale explorer** — a ten-step logarithmic ladder from a human to
  the observable universe, with a smooth slider, previous/next controls and the
  ratio between steps.
- **Spacecraft HUD** — chapter navigation, mission progress, audio, quality
  (auto/low/medium/high), fullscreen, information sheet, home, keyboard
  shortcuts.

### Keyboard

`1`–`6` chapters · `E` solar explorer · `G` gravity sandbox · `U` universe
scale · `I` information · `M` mute · `F` fullscreen · `Esc` close.

## Performance

- Only the active chapter's scene is mounted. The canvas stops rendering when
  the journey is off screen.
- Quality tiers set star/particle budgets, sphere segments and DPR caps
  (`src/lib/quality.ts`). The initial tier is chosen from screen width and CPU
  cores.
- Star fields, the galaxy, asteroids and cosmic-web nodes are single draw calls;
  the asteroid belt is an `InstancedMesh`.
- Textures are JPEG/PNG in `public/textures` and load lazily with each scene.
  Canvas textures for glows and sprites are generated at runtime (no requests).
- Geometries and materials are disposed by React Three Fiber when a chapter
  unmounts.
- `prefers-reduced-motion` disables Lenis smoothing, camera drift, ambient
  rotation and warp animations. The scroll mapping still applies.

## Structure

```
public/textures/            planetary and sun textures (CC BY 4.0)
src/
  App.tsx                   page composition, scroll start, intro lock
  content.ts                every word on the page
  data/planets.ts           planet figures and scene scale
  data/scale.ts             log scale ladder
  lib/gravity.ts            RK4 N-body physics (+ tests)
  lib/scroll.ts             Lenis + ScrollTrigger, one progress object
  lib/audio.ts              procedural ambient audio (Web Audio)
  lib/quality.ts            quality tiers and DPR
  lib/math.ts               easing and range helpers (+ tests)
  store.ts                  Zustand UI state
  three/                    one component per chapter + canvas host, rig, camera
  components/               intro, HUD, dock, chapter copy, sandbox, scale, closing
```

## Science, assets and licences

See [ASSETS.md](./ASSETS.md) for texture licences and source links. Figures are
rounded from NASA/ESA public fact sheets. Nebulae, the black hole lensing and
the galaxy are artistic visualisations, not photographs; the interface says so
where it matters.

## Spaceflight Simulator (V1.3)

A playable 3D flight module reachable from module navigation.

- Three spacecraft: Pathfinder, Velocity, Titan, with distinct handling.
- Flight modes: Assisted (auto-stabilization) and Newtonian (persistent momentum).
- Controls: W/S thrust, A/D yaw, Q/E roll, mouse look, Space/Ctrl vertical, Shift boost, X brake, C camera, M map, H home, Esc pause.
- Four cameras: chase, first-person, cinematic, free-look.
- Destinations include planets, Moon, Pluto, Sun, space station. Autopilot and hyperspace travel.
- Space station docking with distance/alignment/velocity checks.
- Exploration missions stored in localStorage.
- Lazy-loaded; adaptive quality; FPS diagnostic.
- Simplified educational physics; artistic distance compression; hyperspace is fictional.

## Planetary Exploration (V1.4.1)

A playable surface exploration module reachable from module navigation or by
landing from the Spaceflight Simulator.

- Five bodies: Moon, Mars, Mercury, Titan, Europa. Scientifically inspired
  simulations, not exact geographical reconstructions.
- Chunked, seeded procedural terrain (5×5 chunks) with level-of-detail
  resolution, craters, ridges, valleys, dunes, ice fractures and instanced rocks.
  Chunks share one height function, so their edges match exactly.
- Procedural albedo and normal textures generated in code, so every texture is
  owned by the project. No third-party image assets are used.
- Body-specific lighting, fog, haze, sun direction, sky objects and geology.
- Animated astronaut: walk/run swing, air pose, helmet and reflective visor,
  backpack, terrain tilt, flashlight.
- Six-wheel rover: wheel spin, steering, slope physics, suspension tilt,
  acceleration, braking, reverse, chase/cockpit cameras and headlights.
- Dust particles for movement and touchdown on bodies with loose material.
- Cinematic landing with atmospheric entry glow, deployable legs, dust burst and
  skip, abort and reduced-motion alternatives.
- Scientific scanner with material analysis, environmental readings and a
  persistent discovery journal. Missions are body-specific.
- Four graphics presets: Low, Medium, High and Ultra, with automatic quality and
  adaptive internal render scale.
- Surface HUD, local map, mobile touch controls.
- Audio is procedural and muted by default. Airless bodies never get an external
  wind loop.

Controls: W/A/S/D move · Mouse look · Space jump · Shift sprint · E interact ·
C camera · F flashlight · L headlights · M map · R return to spacecraft ·
Esc release the mouse. Rover: W accelerate · S brake/reverse · A/D steer ·
Space handbrake · C camera · L headlights · E exit.

## Known limitations

- Planet orbits and sizes are compressed for legibility. Relative scale is
  available for planet radii and distances, but the Sun cannot be shown to true
  scale (109 Earth diameters) without the planets becoming invisible.
- The black-hole lensing is a screen-space approximation, not a ray-traced
  geodesic solution.
- The gravity sandbox is two-dimensional and uses softened Newtonian gravity.
  It is stable and genuinely integrated, not a recorded animation.
- Audio is procedural; it is intentionally sparse. Browsers require the user
  gesture described above before sound can start.
- The terrain is a 200 × 200 unit chunked patch. It does not stream new chunks
  as the player crosses the edge; the distant ridge ring and fog hide the border.
- Post-processing is limited to ACES tone mapping, renderer shadows and a CSS
  colour grade/vignette. Screen-space ambient occlusion and bloom are not
  implemented.
- Automated browser tests cover the production smoke path, all five surfaces,
  the main panels and the mobile controls. Rover and physics behaviour still
  need manual play-testing for feel.
- Performance numbers reported in the changelog come from the automated
  software-rendered browser. They do not represent a real GPU.
