# Changelog

## V1.4.1 — December 2026

### Added
- Chunked 5×5 terrain with shared height function and no chunk seams.
- Procedural albedo and normal textures for every body (project-owned).
- Body-specific geology: ridges, valleys, dunes, ice fractures, distant ridges.
- Animated astronaut limbs, helmet visor, backpack and terrain tilt.
- Rover wheel spin, steering, suspension tilt, slope physics, headlights and
  cockpit/chase cameras.
- Atmospheric entry glow, landing leg deployment and touchdown dust.
- Dust particle trail pool with quality-based limits.
- Scanner analysis, environmental readings and persistent discovery journal.
- Body-specific mission lists and progress bar.
- Ultra graphics preset, adaptive internal render scale and off-screen render
  suspension.
- Procedural footstep, rover motor, scanner, landing and wind audio. Airless
  bodies have no external wind loop.
- Additional unit tests for terrain normal, landmarks, materials, missions and
  quality tiers.
- Playwright coverage for all five surfaces, scientific panels, rover controls
  and mobile controls.

### Changed
- Quality type now includes `ultra` across the app.
- Planetary scene rewritten to use chunk geometry, texture disposal and shared
  materials.
- Version raised to 1.4.1.

## V1.4 — December 2026

### Added
- Planetary Exploration module: five bodies (Moon, Mars, Mercury, Titan, Europa).
- Seeded procedural terrain, craters, rocks, samples, waypoints.
- Cinematic landing sequence with skip/abort/reduced-motion.
- Astronaut movement, first/third person cameras, terrain collision, recovery.
- Driveable six-wheel rover with enter/exit.
- Scientific scanner and local discovery log.
- Exploration missions stored in localStorage.
- Surface HUD, local map, mobile touch controls.
- Unit tests for terrain generation.
- Playwright smoke coverage for planetary exploration.

## V1.3 — December 2026

### Added
- Spaceflight Simulator module: three spacecraft, flight physics, four cameras, cockpit HUD, destinations, autopilot, hyperspace, space station docking, missions, diagnostics.
- Unit tests for flight physics.
- Playwright smoke coverage for simulator entry and exit.

## V1.1 — December 2026

### Changed
- Improved planetary lighting, texture clarity and atmospheric scattering on Earth.
- Improved Saturn rings with lit, alpha-masked material.
- Improved Sun surface rotation and corona pulse.
- Improved orbit line visibility and planet label contrast.
- Refined star fields with layered depth and colour.
- Refined galaxy spiral arms and black-hole lensing approximation.
- Improved cinematic camera drift and transitions.
- Added responsive module navigation (Cosmic Journey, Solar System Explorer, Cosmic Laboratory, Space Encyclopedia, Settings).
- Lazy-loaded below-the-fold interactive sections.
- Added disposal of generated geometries to reduce memory churn.
- Updated README and asset attribution.

### Fixed
- Bottom-left chapter indicator no longer overlaps scientific information on tablet widths.
- Planetary labels no longer overlap text and controls as aggressively.
- Smaller navigation labels now have stronger contrast.
- Interactive controls expose tooltips.

### Added
- ROADMAP.md
- CHANGELOG.md

## V1.0 — Initial release

- Scroll-driven 3D journey across six chapters.
- Solar system explorer, gravity sandbox, universe scale explorer.
- Procedural audio, quality tiers, reduced-motion support.
- Playwright smoke test and Vitest unit tests.
