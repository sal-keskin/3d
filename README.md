# Motion Lab

3D-printable objects that move, with a viewer that shows them working.

![Music carousel in the viewer](docs/music.png)

| Object | What it does | To buy |
|---|---|---|
| **Muscle buggy** (164 × 88 × 72 mm, 158 g of plastic) | Push it to spin up a steel flywheel (1:9 gears), let go and it keeps driving. Four sprung wheels, a turning roof gun. Can also be built with a pull-back rubber band. 19 printed pieces. | 8 wide M8 washers (DIN 9021), 3 mm rod (about 300 mm), 6 O-rings 36 × 3 mm, 4 click-pen springs |
| **Car carousel** (117 × 101 × 109 mm, 144 g of plastic) | Turn the steering wheel: six mini cars circle and bob on a wavy track. 20 printed pieces, no glue. | Nothing, or one N20 motor |
| **Music carousel** (101 × 101 × 158 mm, 200 g of plastic) | Turn the top by hand and let go: a pull-string music box plays, winds its string back in and turns six galloping horses. No battery. 14 printed pieces, no glue. | One battery-free pull-string music box, 55 × 50 × 32 mm (`ipli müzik kutusu pilsiz`) |
| **Pencil holder** (150 × 82 × 73 mm, 214 g of plastic) | A desk radio for pencils, after Dieter Rams. 25 holes hold pens up to 10.5 mm thick, and the dial lifts them all by 29 mm so you can reach the short ones. 5 printed pieces, no glue, no screws. | 4 self-adhesive rubber feet, 8 mm |
| **Desk clock** (120 × 115 × 76 mm, 128 g of plastic) | Square front, round dial, triangle from the side. Runs without a tick and has no alarm: the only control is the wheel that sets the time. 6 printed pieces and one nut, plus four spare hands. | One silent sweep clock movement with a 16 mm shaft (`askısız 16 mm akar sessiz saat mekanizması`), 1 AA battery, 4 self-adhesive rubber feet, a drop of super glue |
| **Fit test** | A small bar with seven holes. Tells you which gaps your printer needs. | Your rod |

**Three colors, three beds.** Each object uses three filaments and prints on three 220 × 220 mm beds, one color per bed, so there is
no filament swap. The third color is a small bed for the parts that should stand out: the crown and roof ring of the carousels, the rims, bumper and gears of the buggy.

Few pieces, because the colors come from parts that show through each other:

- **Carousels:** the light roof is one flat star. It folds over the roof, and the roof ring holds its ends down. In the music carousel the
  middle column, the string drum and the crown with the heart are one gold part that comes out through the roof.
- **Buggy:** cabin, engine and hood panel are one dark part that comes up through the body from below. The shock towers are part of the body.
  Bumper and tail plate slide over tongues at both ends and hold body and chassis together. Only the wheels, gears and washers need glue.
- **Pencil holder:** the third color is a single 1 g pin. If the shop charges extra for it, choose "Same as base" and it needs only two beds.
- **Desk clock:** the 60 marks are one dark plate behind the front. It comes up through slots, so nothing is painted. The third color is only
  the second hand.

## Use it

Open `index.html` in a browser. It is one file and works offline. (On GitHub, use "Download raw file" first.)

- **Listen:** press Sound. The music carousel plays a music box tune ("Für Elise"), the car carousel an organ tune ("Daha dün annemizin")
  and the buggy its motor and horn. The tune follows the motion. A real music box plays its own melody.
- **Look:** play the motion, drag the time slider, or switch to the exploded, inside and print bed views.
  "Inside" takes the covers off so you can watch the gears and flywheel, or the string drive.
- **Pick a color set** (Rose, Midnight, Burgundy, Light, Black and more), or set each color to the filaments you have.
- **Change sizes:** match the rod, O-rings and springs you actually have.
- **Weigh:** volume, grams and filament length for PLA, PETG or TPU, including the added parts.
- **Order:** no printer? See below.
- **Save:** one 3MF file per bed, already laid out, or single STL files.

Ready-made STL files in the standard sizes are in [`stl/`](stl). `_x2` in a file name means print two.

## Order from a print shop

Set your sizes, colors and plastic, then press **Order package (ZIP)**. Everything in it is in Turkish and matches your settings:

- `siparis-formu.pdf`: a form with a picture of the finished object, all print settings, and every part with its picture, file
  name, number of copies, size, weight, layer height, walls and brim. It ends with what the shop should check before sending.
- `mesaj.txt`: the same as a message. **Copy message** puts it on the clipboard for WhatsApp or e-mail.
- One folder of numbered STL files per color. The number of copies is in each file name.
- `hazir-tabla-3mf/`: the same parts already laid out on beds, for shops that prefer that.

![First page of the order form](docs/order-form-1.png)

Ready-made packages in the standard sizes are in [`siparis/`](siparis). For the music carousel, buy and measure the music box first.

## Print settings

- 0.2 mm layers, 0.4 mm nozzle, 3 walls, 15% infill, **no supports**.
- Add a brim to the parts marked with it: flywheel hub, gun, finger pin, mini cars, the music carousel's column, the lace and roof rings of the carousels, and the clock hands.
- Carousels: print the part with the wavy track, the horses and the car poles with 0.12 mm layers. Do not use silk filament for parts that slide.
- Carousels: print the platform and one horse (or one car pole) first. It must fall through the slot under its own weight. If it does not, raise
  "Gap for moving parts" before you print the rest.
- Print the gears slowly, and clean any stringing off the teeth.
- Print the fit test first and type your two gaps into the viewer.

Assembly steps for each object are at the bottom of the viewer's side panel.

## The music box drive

![The string runs from the music box over a fixed guide to the drum](docs/music-inside.png)

The music box is not opened or changed. Its string goes over a smooth fixed guide and around a drum at the foot of the column, under the platform. Turning the
top clockwise pulls the string out and winds the box. When you let go, the box pulls the string back in while it plays, and
that turns the carousel.

**Test the music box before you print.** Pull the string, tie on about 200 g (a phone) and let go. By calculation the carousel
needs a pull of about 50 g, so a box that lifts a phone has plenty to spare. If yours is too weak, the same parts still work:
lead the string out through a heart at the back, tie the white ring back on and turn the carousel by hand. Then measure the box and the
fully pulled string, and enter the sizes in the viewer. The string length (250 mm) and the position of the string hole are
guesses until you do.

## Learning from an earlier carousel

STLFLIX made a video about [how their printed carousel first jammed and how they fixed it](https://www.youtube.com/watch?v=5Y2WILQQ56A).
The shapes here are our own, but these lessons went into both carousels (taken from the video's description and preview pictures):

| What went wrong or helped there | What we do |
|---|---|
| Print direction decided whether the poles slid or jammed | Poles print lying flat, and their first layers are slightly narrower so the bulge on the bed cannot catch |
| A new, wide, curved foot runs smoothly on the wavy track | The foot is now 7.2 mm wide with a gentle curve (radius 8 mm), so it rolls over the steps between layers. It was a 4.8 mm wide round tip |
| Long guides stop the poles from tilting | Each pole is guided twice, in the platform and 30 to 40 mm higher in the roof |
| Every printer needs different gaps | The gap is a setting (0.3 mm to start with), and the order form asks the shop to try one horse first |

Everything that turns in the music carousel now hangs on the rounded tip of the post instead of rubbing on a ring. With the same formula, the
pull needed at the string drops from about 100 g to about 50 g. (An earlier version of this page said 70 g; that formula left out the steps between layers.)

## The pencil holder and Dieter Rams

![Pencil holder in the viewer](docs/pencil.png)

The starting point is the Braun T3 pocket radio from 1958: a plain box with a square of speaker holes and one round dial. It borrows ideas, not the
product: there is no Braun name or logo, and every feature does a job here.

| Rams' idea | What it does here |
|---|---|
| T3: a square of round holes | Each hole holds one pencil. Walls under the holes and a cone-shaped cup keep it upright |
| T3: one round dial | A real control. A four-start screw under it lifts all pencils in less than one turn |
| One grid for everything | The distance between two holes (13.6 mm) is the module. The box is 11 × 6 modules, the dial is 4 wide, and the outer hole centers and the dial each stay 1 away from every edge |
| ET66 calculator: one yellow key in a black field | One colored part, the finger pin. It marks the only thing you can operate, it is the grip, and it points to the scale |
| [Good design is understandable](https://www.vitsoe.com/gb/about/good-design) | Eleven dots around the dial grow from low to high, so it needs no text |
| Good design is honest | The motion in the viewer is what the parts do. The dial has no fake function and the holder makes no radio sound |
| Good design is long-lasting | Nothing is glued. A notch at the back opens the box with a coin |

With 11 mm holes the box comes out at 150 × 82 mm. The [T3 in the LACMA collection](https://collections.lacma.org/object/242170) measures 149 × 83 mm.

![Seen from above](docs/pencil-top.png)

![The screw, the lift and the base](docs/pencil-inside.png)

By calculation, friction under the dial holds the lift at any height with about twice the needed force (friction value 0.2). That is why it must stay free
of oil and wax. A nub under the dial runs in a hidden groove and stops it at both ends, so a hard turn cannot push the base off.

The housing and the dial print on their faces, so the visible side copies the surface of the print bed. The order form asks for a clean, textured bed and matte PLA.

## The desk clock

![Desk clock in the viewer](docs/clock.png)

The front is a square, the dial a circle, the side a triangle: the three basic shapes of the Bauhaus. The rest follows Dieter Rams, whose
team at Braun made clocks like the [AB 1 from 1987, credited to Dietrich Lubs](https://www.core77.com/posts/24660/A-History-of-Braun-Design-Part-2-Timepieces).
It borrows ideas, not the product: there is no Braun name or logo.

| Idea | What it does here |
|---|---|
| As little design as possible | No numerals, no glass, no buttons, no alarm. Twelve thick marks and 48 thin ones are enough to read the time |
| [Braun's alarm clocks shared a yellow second hand](https://www.cooperhewitt.org/2018/02/24/ahead-of-the-times/) | One yellow part on a quiet clock. It shows that the clock is running, because you cannot hear it |
| [Kandinsky's color survey at the Bauhaus](https://artsandculture.google.com/story/OwURAJwcVUkTow): yellow triangle, red square, blue circle | The second hand grows out of a yellow cone, a triangle from the side. The color set "Bauhaus" makes the square front red as well |
| One grid for everything | The module is one twelfth of the front, 10 mm. The dial ends 5 modules from the center, the thick marks are 1 module long, the hour hand reaches 3 |
| Golden triangle | From the side the angles are 36° and 72°, so the long side is 1.618 times the base. The dial leans back 18° and faces you at a desk |
| Honest | The yellow cone looks like decoration, but it covers the nut and the shaft. The holes in the back are the handle that opens it |

![From the side](docs/clock-side.png)

![All parts](docs/clock-exploded.png)

### Buy the movement first

The clock is drawn for the EXİZ TİCARET movement on Trendyol (`Askısız 16 mm Akar Sessiz Duvar Saati Mekanizması`). "Akar" means the second hand glides instead of jumping once a second, and that is what makes it silent. A
real wind-up movement always ticks, so this clock runs on one AA battery and you only turn the wheel to set the time.

| Measure on your movement | Drawn for | What to do if yours is different |
|---|---|---|
| Case | 56 × 56 × 16 mm, raised ring around the shaft up to 16 mm wide | This is the usual size. Up to 17 mm deep fits. For a deeper one make the front larger: 124 mm gives 1.4 mm more room |
| Threaded part of the shaft | 9 mm | 9 to 10 mm: leave it. 7 to 8.5 mm: set "Thread length". The front needs 6.2 mm for wall, washer and nut, so the versions with a 10 mm shaft are probably too short |
| Hour shaft, minute shaft | 5.5 and 3.5 mm | Each hand is printed three times: no dot for this size, one dot below for a thinner shaft (5.1 and 3.2 mm), two dots for a thicker one (5.9 and 3.8 mm) |
| Second hand | A 1 mm pin | A printed hole that small is not reliable. Cut the arms off the metal hand that comes with the movement and glue its middle into the yellow cone |

Case, thread and shaft length come from the Turkish seller's pictures. The seller does not give the thickness of the two shafts. A shop that sells the same kind of
movement names [hand holes of 5.5 and 3.5 mm](https://clockshop.com.au/press-fit-sweep-clock-movement-16mm-shaft), and a
[drawing of a similar one](https://static.rapidonline.com/pdf/85-1430.pdf) says 5.1 and 3.2 mm. That is why there are three sizes.

The metal hands in the box do not fit this dial. The minute hand is 65 mm long and the front ends 60 mm from the center.

The body prints on its face, so the visible side copies the surface of the print bed. The order form asks for a clean, textured bed and matte PLA. Fronts from
124 mm up need a fourth bed, because the back and the dial plate no longer fit on one.

## The other objects

![Muscle buggy in the viewer](docs/buggy.png)

![The flywheel gearbox](docs/buggy-inside.png)

![Car carousel in the viewer](docs/carousel.png)

## What has been checked

`npm test` builds each object in many sizes and checks that every part is one closed solid, fits the bed, does not
collide with other parts through its full motion, never starts printing in mid-air, and that each object needs at most three
beds and three colors (soft TPU tires and clocks from 124 mm up need one more bed). For the clock it also checks that the back slides out, that the hands clear each
other in every mix of sizes, that they hold on to at least 1 mm of the shaft, and that it does not tip over. It also checks that the order form lists every part and copy. `test/slice.mjs` slices each STL
with PrusaSlicer. The weight calculator came out within about 3% of the slicer
in total for each object. Single parts are mostly within 10%.

Nobody has printed these yet. Gear noise, rolling distance, spring feel and how strongly a music box pulls can only be judged on a real print. The motion in
the viewer is calculated from the geometry; it is not a full physics simulation.

## Change the code

```
npm install
npm run build    # writes index.html
npm test         # geometry checks
npm run stl      # rewrites stl/
```

Each object is one file in `src/`: `buggy.js`, `carousel.js`, `music.js` (with `horse.js`),
`pencil.js`, `clock.js`, `fittest.js`. The folding roof star, the pivot and the sliding feet are in `canopy.js`, patterns and pockets in `inlay.js`, tunes in
`sound.js`, the order form in `order.js` with its Turkish texts in `turkish.js`. Built with
[three.js](https://threejs.org) (MIT) and [Manifold](https://github.com/elalish/manifold) (Apache 2.0).
