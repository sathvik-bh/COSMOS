# Changelog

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
