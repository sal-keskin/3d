# Motion Lab

3D-printable toys that move, with a viewer that shows them working.

![Muscle buggy in the viewer](docs/buggy.png)

| Object | What it does | To buy |
|---|---|---|
| **Muscle buggy** (161 × 95 × 74 mm, 157 g of plastic) | Push it to spin up a steel flywheel (1:9 gears), let go and it keeps driving. Four sprung wheels, a turning roof gun. Can also be built with a pull-back rubber band. | 8 wide M8 washers (DIN 9021), 3 mm rod (about 310 mm), 6 O-rings 36 × 3 mm, 4 click-pen springs |
| **Car carousel** (113 × 97 × 102 mm, 133 g of plastic) | Turn the steering wheel: six mini cars circle and bob on a wavy track. | Super glue, or one N20 motor as well |
| **Fit test** | A small bar with seven holes. Tells you which gaps your printer needs. | Your rod |

**Two colors, two beds.** Each object uses two filaments and prints on two 220 × 220 mm beds, one color per bed, so there is
no filament swap. The patterns are thin plates that you glue into matching pockets.

## Use it

Open `index.html` in a browser. It is one file and works offline. (On GitHub, use "Download raw file" first.)

- **Look:** play the motion, drag the time slider, or switch to the exploded, inside and print bed views.
  "Inside" takes the body off so you can watch the gears and flywheel.
- **Change colors** to the filaments you have.
- **Change sizes:** match the rod, O-rings and springs you actually have.
- **Weigh:** volume, grams and filament length for PLA, PETG or TPU, including the added parts.
- **Save:** one 3MF file per bed, already laid out, or STL files.

Ready-made STL files in the standard sizes are in [`stl/`](stl). `_x2` in a file name means print two.

## Print settings

- 0.2 mm layers, 0.4 mm nozzle, 3 walls, 15% infill, **no supports**.
- Add a brim to the small parts: flywheel hub, pegs, shocks and mini cars.
- Print the gears slowly, and clean any stringing off the teeth.
- Print the fit test first and type your two gaps into the viewer.

Assembly steps for each object are at the bottom of the viewer's side panel.

![The flywheel gearbox](docs/buggy-inside.png)

![Car carousel in the viewer](docs/carousel.png)

## What has been checked

`npm test` builds each object in many sizes and checks that every part is one closed solid, fits the bed, does not
collide with other parts through its full motion, never starts printing in mid-air, and that each object needs at most two
beds and two colors (soft TPU tires need a third bed). `test/slice.mjs` slices each STL
with PrusaSlicer. The weight calculator came out within about 2% of the slicer
in total for each object, and at most 11% off for any single part.

Nobody has printed these yet. Gear noise, rolling distance and spring feel can only be judged on a real print. The motion in
the viewer is calculated from the geometry; it is not a full physics simulation.

## Change the code

```
npm install
npm run build    # writes index.html
npm test         # geometry checks
npm run stl      # rewrites stl/
```

Each object is one file in `src/`: `buggy.js`, `carousel.js`, `fittest.js`. Patterns and pockets are in `inlay.js`. Built with
[three.js](https://threejs.org) (MIT) and [Manifold](https://github.com/elalish/manifold) (Apache 2.0).
