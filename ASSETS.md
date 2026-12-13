# Assets, licences and scientific sources

## Planetary textures

All planet, Moon and Sun textures in `public/textures/` come from
**Solar System Scope** — https://www.solarsystemscope.com/textures/

Licence: **CC BY 4.0** — https://creativecommons.org/licenses/by/4.0/
They may be reused and modified with attribution. Attribution is shown in the
site footer ("Solar System Scope").

| File | Object |
| --- | --- |
| `2k_mercury.jpg` | Mercury surface map |
| `2k_venus_surface.jpg` | Venus surface map |
| `2k_earth_daymap.jpg` | Earth, day |
| `2k_earth_nightmap.jpg` | Earth, night lights |
| `2k_earth_clouds.jpg` | Earth clouds |
| `2k_moon.jpg` | Moon |
| `2k_mars.jpg` | Mars |
| `2k_jupiter.jpg` | Jupiter |
| `2k_saturn.jpg` | Saturn |
| `2k_saturn_ring_alpha.png` | Saturn ring alpha |
| `2k_uranus.jpg` | Uranus |
| `2k_neptune.jpg` | Neptune |
| `2k_sun.jpg` | Sun |

Textures were downloaded once and are served from this project. They are not
hotlinked.

## Generated visuals

These are drawn in code and have no third-party licence:

- Star sprites, glow sprites and the galaxy sprite (`src/three/sprites.ts`)
- Nebula clouds (GLSL fBm shaders)
- The black-hole background, accretion disk and photon ring (GLSL)
- Cosmic web nodes and filaments
- Gravity sandbox rendering (2D canvas)

## Typefaces

Loaded from Google Fonts (allowed by their terms):

- **Michroma** — display
- **Inter** — text
- **JetBrains Mono** — telemetry
- **Instrument Serif** — the italic word in the subtitle

## Scientific sources

Figures shown in the interface are rounded from these public sources:

- NASA Science — Earth facts: https://science.nasa.gov/earth/facts/
- NASA Science — Solar system: https://science.nasa.gov/solar-system/
- NASA NSSDCA — Planetary fact sheets: https://nssdc.gsfc.nasa.gov/planetary/factsheet/
- NASA Science — Galaxies: https://science.nasa.gov/universe/galaxies/
- NASA Science — Nebulae: https://science.nasa.gov/universe/nebulae/
- NASA Science — Black holes: https://science.nasa.gov/universe/black-holes/
- NASA Science — The universe: https://science.nasa.gov/universe/
- ESA — https://www.esa.int/
- Event Horizon Telescope (first black-hole image, 2019): https://eventhorizontelescope.org/

## What is artistic

- Planet and moon sizes and distances in the 3D scenes are compressed, except
  in the solar explorer's relative-scale mode (planet radii and AU distances).
- The galaxy's star positions are procedurally generated; the shape follows the
  barred-spiral description, not a photographic map.
- The nebulae are shader clouds, not images of real objects.
- The black-hole lensing bends a screen-space star field. It is not a
  general-relativistic ray trace.
- The cosmic web is a schematic.
- Aurora/atmosphere colours are boosted for legibility.

Nothing in this project is an official NASA or ESA product, and no endorsement
is implied.
