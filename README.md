# Motion Lab

3D-printable toys that move, with a viewer that shows them working.

![Muscle buggy in the viewer](docs/buggy.png)

| Object | What it does | To buy |
|---|---|---|
| **Muscle buggy** | Push it to spin up a steel flywheel (1:9 gears), let go and it keeps driving. Four sprung wheels. Can also be built with a pull-back rubber band. | 6 wide M10 washers (DIN 9021), 3 mm rod (about 375 mm), 10 O-rings 40 × 5 mm, 4 springs 0.5 × 6 × 25 mm |
| **Car carousel** | Turn the crank: six mini cars circle and bob on a wavy track. | Nothing, or one N20 motor |
| **Fit test** | A small bar with seven holes. Tells you which gaps your printer needs. | Your rod |

## Use it

Open `index.html` in a browser. It is one file and works offline. (On GitHub, use "Download raw file" first.)

- **Look:** play the motion, drag the time slider, or switch to the exploded, inside and print bed views.
  "Inside" takes the body off so you can watch the gears and flywheel.
- **Change sizes:** match the rod, O-rings and springs you actually have.
- **Weigh:** volume, grams and filament length for PLA, PETG or TPU, including the added parts.
- **Save:** a 3MF file laid out for a 220 × 220 mm bed, or STL files.

Ready-made STL files in the standard sizes are in [`stl/`](stl). `_x2` in a file name means print two.

## Print settings

- 0.2 mm layers, 0.4 mm nozzle, 3 walls, 15% infill, **no supports**.
- Add a brim to the small parts: flywheel hub, pegs, shock caps and mini cars.
- Print the gears slowly, and clean any stringing off the teeth.
- Print the fit test first and type your two gaps into the viewer.

Assembly steps for each object are at the bottom of the viewer's side panel.

![The flywheel gearbox](docs/buggy-inside.png)

![Car carousel in the viewer](docs/carousel.png)

## What has been checked

`npm test` builds each object in many sizes and checks that every part is one closed solid, fits the bed, does not
collide with other parts through its full motion, and never starts printing in mid-air. `test/slice.mjs` slices each STL
with PrusaSlicer. The weight calculator came out 2% below the slicer in total, and at most 9% off for any single part.

Nobody has printed these yet. Gear noise, rolling distance and spring feel can only be judged on a real print. The motion in
the viewer is calculated from the geometry; it is not a full physics simulation.

## Change the code

```
npm install
npm run build    # writes index.html
npm test         # geometry checks
npm run stl      # rewrites stl/
```

Each object is one file in `src/`: `buggy.js`, `carousel.js`, `fittest.js`. Built with
[three.js](https://threejs.org) (MIT) and [Manifold](https://github.com/elalish/manifold) (Apache 2.0).
