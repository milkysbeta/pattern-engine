# MONO — Pattern Engine

Generative monochrome pattern instrument. WebGL2, single page, no dependencies.
Gallery-grade black & white tiling patterns with liquid morphing, film grain,
pseudo-3D, lens blur / tilt-shift and full slider control. Symmetry always
comes from the pattern geometry itself — shapes are never sliced or folded.

## Run

```
node server.js        →  http://localhost:8123
```

(Any static server works. It also runs from `file://` in most browsers.)

## The idea

Every pattern is a **continuous mathematical field** evaluated per pixel.
Morphing blends the *fields* before the black/white threshold, and each
pattern claims soft drifting regions proportional to its weight — so
transitions melt gently region-by-region instead of crossfading or
interfering everywhere at once.

Patterns:
| name | math |
|---|---|
| HALFTONE | hexagonal grid, cell size driven by the control field |
| VORTEX | log-polar diamond lattice (integer arms → seamless), perspective tilt |
| MEANDER | per-hex triskelion spirals, random chirality per cell |
| CUBES | concentric hex rings with 3-sector offset (isometric cube illusion) |
| TURING | domain-warped stripes ≈ reaction-diffusion maze |
| FUNGUS | colonies nucleate and grow hyphae outward, branching generationally |

### Fungus — symmetry without folding

Colonies nucleate at seed points and grow: an irregular lobed front advances,
filaments radiate from each nucleus at constant physical thickness, and finer
generations (2×, 4×) fade in with radius so the hyphae appear to branch as
they extend. Filaments taper to nothing exactly at the growth front.

Symmetry is produced by replicating the **seeds in their own rotated frames**,
not by folding screen space — so an n-fold composition is a ring of *n whole
organisms*, never a sliced wedge. Bilateral adds a mirrored twin per colony
(a union of two whole colonies). `colony merge` smooth-unions neighbours so
they fuse organically where they touch, like real mould plates.

- `nuclei` 1 with `nucleus ring` 0 → one colony growing from the centre
- `nuclei` n with `nucleus ring` > 0 → n colonies in a ring, n-fold symmetric
- LFO `growth` slowly → the colony breathes outward and recedes
- `stroke` sets hypha thickness, so the FIELD (and therefore an image or the
  webcam) can drive filament weight across the frame

### LIFE — worm motion and coral growth

Three independent motions, all evaluated in each colony's local frame so
n-fold symmetry is preserved exactly while everything moves:

- `undulate` / `undulate wave` / `undulate rate` — a wave travelling
  *outward along* each filament, displacing it sideways. This is the
  worm/serpentine motion; the wave phase is offset per tendril so they
  never writhe in unison.
- `tip reach` / `tip rate` — each filament extends and draws back on its
  own phase, so the colony creeps outward like accreting coral.
- `tip swell` — a Haeckel-style swelling before each tip, the ornamental
  bulb that makes radiolarian spines read as organic rather than drawn.

Cost note: fungus is the heaviest pattern. Measured at 1440p with 4× edge
quality: a single colony ≈100 fps, a 6-nucleus bilateral ring ≈58 fps.
Colonies stacked at the centre (`nucleus ring` 0 with many `nuclei`) can't
be distance-culled, so keep nuclei low in that mode. Drop *edge quality* to
standard or lower *render res* if you push it. Motion features are skipped
entirely when their sliders sit at zero.

### v1.8 forms — six reference studies

| name | idea |
|---|---|
| PETALS | hex lattice through the conformal log-polar map: hexes stay hexes while they shrink into a vanishing eye; `zoom flow` makes it an endless tunnel, `spiral` shears it (seam stays exact) |
| HIVE | each hex cell picks an emblem from the control field at its centre: hatched iso-cube → bold white ring → spider web. Grey faces are drawn as hatching so output stays pure B/W |
| ASANOHA | hemp-leaf star (vertex→centroid lines in every triangle); stroke ← field gives the hairline-to-bold gradient; optional diamond frame |
| TRIPOD | three quadratic-bezier arms with ball ends, smooth-unioned; `interlock` adds a second honeycomb sub-lattice rotated 180° so the curls nest; `wriggle` sends a wave through the curl |
| ORB | sphere sliced into wavy latitude bands that pinch into lozenges and taper to rounded tips at the limb; spins; `tile orbs` repeats it on a hex lattice |
| CORAL | real Gray-Scott reaction-diffusion on the GPU (half-float ping-pong), sampled with a cubic B-spline so contours stay smooth curves. Seeds: noise / centre bloom / mirror / 4-fold. The Laplacian is summed in mirror-paired order, so symmetric seeds stay **exactly** symmetric forever. Dead regions re-nucleate via `spores`. |

**MEANDER** (v1.8.1) is now whole triskelion medallions: alternating hands
spin like gears (`meander spin`), with a phase ripple across the lattice
(`meander ripple`) and a grout ring (`meander grout`). The old flicker came
from hashing float cell centres, which differ per pixel, so random choices
flipped inside a cell; cells now hash an exact integer id.
**CUBES** rings flow outward through every cube (`cube flow`), faces slide
against each other (`cube slide`), both rippling across the grid
(`cube ripple`); face seams are anti-aliased against the neighbouring face.

`corner round` (SHAPE) softens the hex-family corners (petals, hive, asanoha kites).
Perf at 1440p, 4× edge quality: 2–4 ms for most, tripod ≈ 8 ms.

The **FIELD** section (radial / linear / noise / wave, mixable) drives dot
size and stroke weight everywhere — this is the "gradient controls
size/stroke" system, and the wave field doubles as the z-depth heat-map look.

**LOAD IMAGE** adds a photo as a fifth field source: its luminance drives
the field like a print halftone (dark areas grow dots). *image drive /
zoom / contrast / invert / mirror* sliders control it; it combines with
every pattern, not just halftone. **WEBCAM** feeds live camera into the
same pipeline (auto-mirrored) — you become the halftone.

Edge quality: **edge quality: ultra** (default) supersamples every pixel
4× with a rotated grid, *aa width* sets the anti-aliasing ramp in pixels
(lower = razor edges), *grain on edges* keeps film grain out of the edge
pixels (0 = perfectly clean edges), and *render res* up to 200 % stacks
more supersampling on top.

Endless motion: **wander** adds quasi-periodic drift to key parameters —
two sines at irrational frequency ratios per param, so the motion never
exactly repeats; phases re-randomise every launch. **auto cycle** fires at
randomised intervals, never picks the same pattern twice in a row, and
revisited presets get small random mutations — no loop, ever.

## Controls

- **Pattern buttons** — morph to that pattern over *morph time* (2–20 s)
- **6 random buttons** — PATTERN / FIELDS / SHAPE / 3D-WAVE / SUBTLE / ALL
- **Blur** — *edge blur* (uniform, only softens shape edges by nature),
  *radial blur* (lens falloff from centre) and *tilt shift* (focus band with
  position + width) — all animatable
- **Presets** — save/recall; 8 factory presets included; *auto cycle*
  drifts between saved presets on a timer (gallery idle mode)
- **Keys** — `H` panel · `F` fullscreen · `R` random all · `S` save PNG
- Panel auto-hides after 5 s; move the mouse to bring it back

## Output

- **PNG** export at 1× / 2× / 4× current resolution
- **REC** captures WebM (VP9, ~80 Mbps). For ProRes:
  `ffmpeg -i mono.webm -c:v prores_ks -profile:v 3 out.mov`
- **Grain**: a bundled film-grain loop (`assets/grain.mp4`, generated with
  ffmpeg — half-res gaussian noise upscaled for authentic ~2px clumps)
  auto-loads on boot. Swap that file for any stock grain loop you prefer,
  or use LOAD GRAIN VIDEO to try one live. Procedural fallback uses a PCG
  integer hash (true white noise, no repeating structure).
  Regenerate the bundled loop:
  `ffmpeg -f lavfi -i "nullsrc=s=960x540:r=24:d=4" -vf "format=gray,geq=lum='random(1)*256',gblur=sigma=0.4,scale=1920:1080:flags=bilinear,eq=contrast=1.5" -c:v libx264 -crf 21 -pix_fmt yuv420p assets/grain.mp4`
- Render res up to 200 % (supersampling) — use for stills and slow scenes

### v1.10 — TUBES, ART, look cycle

- **TUBES** — hexagonal prisms in one-point perspective (line art): each
  cell's back face is scaled and shifted toward a shared vanishing point.
  `camera sway` moves that point (every tube re-angles at once), `depth
  pulse` sends a depth wave from the centre, `mandala rings` > 0 keeps a
  round mandala of cells (0 = infinite field), `hide back edges` drops the
  connectors on walls facing away.
- **ART** — your own drawing as a pattern layer (bundled:
  `assets/art/kaleidoscope.png`, from *KAlidiscope white t.tif*; LOAD ART for
  any other B/W drawing). Its luminance is a field like the rest, so it melts
  into every generative pattern; outside the drawing it steps aside so the
  other pattern shows around it. `spin`, `zoom`, `mirror tile`, and opt-in
  `kaleido segments` (mirror folding; off by default).
- **Auto cycle → cycle through**: *looks* (default) deals every preset from
  a shuffled deck: each look plays once before any repeats, never the same
  twice in a row. *new random forms* or *looks + random* for wilder drift.
  Key **N** = next look now.
- SSAA is now 4 jittered additive passes instead of 4 inlined `shade()`
  calls: the shader holds the pattern library once (the 4× inlined version
  made Windows' D3D compiler time out → GPU context lost).

## SVG export (3D printing · laser · plotter)

EXPORT → **SVG · VIEW** or **SVG · TILE** (`js/svgexport.js`). The shader
renders the raw signed pattern value on an exact sample grid (16-bit packed),
marching squares traces the outline with sub-pixel interpolation, then RDP
simplification + corner-preserving Catmull-Rom → cubic **beziers** (or exact
polygons with *bezier curves* off). Output: one black path, even-odd fill.

- **TILE** — an exact seamless repeat, *across* × *rows* lattice periods.
  Works for single-pattern lattices: HALFTONE, HIVE, ASANOHA, TRIPOD, CUBES,
  MEANDER, ORB (with *tile orbs*), CORAL (the sim domain wraps). For the export
  only, it zeroes rotation/drift/tilt/warp, radial/noise/image fields and the
  per-cell ripple phases, and turns linear/wave fields vertical, so a
  top→bottom gradient survives and left↔right stays seamless.
- **VIEW** — the frame as you see it (any pattern or mix).

Into **Lighter Sleeve Studio**: *Import artwork* → pick the SVG → layout
**Repeat as-is** for a TILE (or **Mirror repeat** for a VIEW) → set *repeats
around*. Tested: a 3×2 asanoha tile imports as 222 shapes and wraps 3× around
the Bic Maxi.

## Website

`site/` is the landing page (live engine as the hero, gallery, features).
`node tools/build.mjs` assembles `dist/`: the landing page at `/` and the
instrument at `/app/` (no snaps, backups or the 38 MB grain master; the web
build uses `assets/grain-540.mp4`, the same grain shown at 2x). No dependencies.

- `npm run preview` → build + serve `dist/` on http://localhost:8124
- Pushing to `main` deploys to **GitHub Pages** via `.github/workflows/pages.yml`
  (enable Settings → Pages → Source: GitHub Actions once).
- `app/?embed` = gallery mode: no panel, nothing saved to localStorage, looks
  cycle on their own. `&look=TUBE%20MANDALA` starts on a look, `&t=12` sets
  seconds per look. Handy for iframes and kiosks.

## MIDI control

Panel → **MIDI · external control** (Chrome / Edge / Brave; the browser asks once for MIDI permission).

- **ENABLE MIDI** — connects every MIDI input; hot-plugging works.
- **LEARN** — click any slider, toggle, dropdown or action button, then move a knob/fader
  or hit a pad to bind it. Mapped controls show a small `CC20` badge. Esc stops learning.
- **LEARN MIX** — move your faders one after another; each is bound to the next
  PATTERN MIX weight (halftone, vortex, meander, …). Made for 8/16-fader controllers.
- Pads bound to a toggle flip it; pads bound to NEXT LOOK / RANDOM ALL / SAVE PNG fire it.
- Mappings live in localStorage (`mono.midi.map`), separate from presets.
- `window.monoControl` — `set(key, value)`, `setNorm(key, 0..1)`, `action("next")`,
  `midi([status, d1, d2])` — the same entry point for gesture, OSC-over-WebSocket or scripts.

## Roadmap (v2)

- Audio input: BPM detection + FFT bands mappable to any slider, beat-triggered morphs (separate audio menu)
- MediaPipe hand/body gesture control
- OSC bridge (MIDI is done — see below; `window.monoControl` is the hook)
- Per-parameter LFOs / keyframe timeline
- PNG-sequence export for lossless ProRes masters
