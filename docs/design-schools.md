# Twelve clocks from twelve design schools

![The twelve clocks](schools.png)

Each clock takes the rules of one school and makes one thing happen with time. None is a copy: the linked works show where the rules come from,
they were not redrawn. There are no names, logos or monograms on the clocks.

All twelve use the silent 56 × 56 × 16 mm movement with a 16 mm shaft from the [main page](../README.md#buy-the-movement-first), one AA battery and the same
hand sizes. Sizes, weights and pieces below are for the standard settings. The weight counts the four spare hands, the number of pieces does not. Printing one clock takes about 18 to 31 hours
at the standard speeds of PrusaSlicer, and less on a fast printer. **Nobody has printed them yet.** The weak points come from checking the models and slicing them.

| | Clock | School | Work that shows the rules | When it happens |
|---|---|---|---|---|
| 1 | [Closing star](#1-closing-star) | Seljuk geometry, Konya, 12th and 13th century | [Pulpit (minber) of the Alâeddin mosque, 1155-56](https://islamansiklopedisi.org.tr/alaeddin-camii--konya) | Every 5 minutes |
| 2 | [Dragonfly](#2-dragonfly) | Art Nouveau, 1890 to 1910 | [Clock by Archibald Knox, about 1905](https://collections.vam.ac.uk/item/O78105) | 11 times in 12 hours |
| 3 | [Crystal](#3-crystal) | Czech Cubism, Prague, 1911 to 1914 | [Brass clock by Josef Gočár, 1913](https://www.themagazineantiques.com/article/what-picasso-inspired-in-prague/) | Every 5 minutes |
| 4 | [Nested squares](#4-nested-squares) | Vienna Secession and Wiener Werkstätte | [Lattice vase by Josef Hoffmann, about 1906](https://onlinecollection.leopoldmuseum.org/en/object/4366-lattice-vase) | 12, 3, 6 and 9 o'clock |
| 5 | [Three dots](#5-three-dots) | Ottoman court art, çintemani, Iznik | [Iznik dish, about 1575-90](https://www.metmuseum.org/art/collection/search/444891) | 11 times in 12 hours |
| 6 | [Eclipse](#6-eclipse) | Space Age, Milan, 1960s | [Sfericlock by Rodolfo Bonetto, 1963](https://www.moma.org/collection/works/4125) | 11 times in 12 hours |
| 7 | [Squiggle](#7-squiggle) | Memphis, Milan, 1981 to 1987 | [Metropole clock by George Sowden, 1982](https://collections.vam.ac.uk/item/O1176221/metropole-clock-sowden-george-j) | Twice a minute |
| 8 | [Twelve steps](#8-twelve-steps) | Brutalism, 1950s to 1970s | [Faculty of Architecture of METU, Ankara, 1961-63](https://www.getty.edu/publications-reports/item/2K7KY4) | Every hour, the cliff at 12 |
| 9 | [Domino](#9-domino) | Glasgow School, around 1900 | [Domino clock by Charles Rennie Mackintosh, 1917](https://www.artfund.org/our-purpose/art-funded-by-you/the-domino-clock) | Every full hour |
| 10 | [Wedge](#10-wedge) | Russian avant-garde, around 1920 | [Poster with a red wedge by El Lissitzky, 1919-20](https://collections.mfa.org/objects/314484) | 11 times in 12 hours |
| 11 | [Poster](#11-poster) | Swiss Style, 1950s and 1960s | [Beethoven poster by Josef Müller-Brockmann, 1955](https://www.stedelijk.nl/en/collection/57028-josef-muller-brockmann-beethoven) | 12:00, the thin ring every hour |
| 12 | [Missing line](#12-missing-line) | De Stijl, Netherlands, 1917 to 1931 | [Composition by Piet Mondrian, 1921](https://www.moma.org/collection/works/79002) | 12, 3, 6 and 9 o'clock |

Two hands meet 11 times in 12 hours, about every 65 minutes. That is why this number comes up so often.

## 1. Closing star

`src/selcuklu.js` · wall · 208 × 208 mm, 39 mm deep · 9 pieces, 221 g, 3 beds · on the order form: Selçuklu yıldızlı duvar saati

A net of lines with a star of twelve points covers the whole front. Its middle turns, because it is the minute hand: the solid point shows the minutes. Every five minutes each line of the turning net runs
on in the fixed one, and for a few seconds the pattern is whole. Under it lies a turquoise star with one long point, the hour.

Weak points: the turning net is wide and thin, and if it is bent the lines do not meet exactly. With up to 5.7 g it is also a heavy minute hand, our own limit is 6 g. The 48 small minute marks are open cuts, so the wall shows through them.

## 2. Dragonfly

`src/artnouveau.js` · desk · 206 × 205 × 71 mm · 8 pieces, 192 g, 4 beds · on the order form: Yusufçuklu masa saati

The dial is a pond with carved leaves, held by two bent stalks. A white water lily is the hour hand and a golden dragonfly the minute hand. It reaches the flower 11 times in 12 hours. The button plays the landing at 2:10:55.

Weak points: the veins of the wings are 1.25 mm wide and can break when they come off the bed. It needs four beds, and the big front leaves no room for a brim. The lid at the back sits 1.5 mm behind the movement, so it does not close over a movement that is deeper than 17 mm.

## 3. Crystal

`src/kubizm.js` · wall · 198 × 209 mm, 47 mm deep · 6 pieces, 244 g, 3 beds · on the order form: Kristalli duvar saati

The front is one color and has no lines. It is made of tilted pyramids, so the light of the room draws the pattern. Twelve brass crystals between them are the hours. The minute hand is the missing inner half of a crystal and completes one every five minutes.

Weak points: the stone body is a long print, about 19 of these hours with 0.16 mm layers, and there is no room for a brim around it.

## 4. Nested squares

`src/viyana.js` · wall · 209 × 209 mm, 38 mm deep · 8 pieces, 175 g, 3 beds · on the order form: Kareli duvar saati

Three thin squares turn inside each other. The filled corner of each one is the tip of a hand. The border is a lattice of small square holes, typical of the Vienna workshops. At 12, 3, 6 and 9 o'clock all squares stand in line.

Weak points: there are no minute marks, and the 340 small holes make the print longer.

## 5. Three dots

`src/cintemani.js` · wall · 208 mm across, 37 mm deep · 8 pieces, 172 g, 3 beds · on the order form: Çintemani duvar saati

Çintemani is a pattern of three dots and wavy tiger stripes. In each dot smaller circles lie off the middle. Here two such circles move: the wide side of the white ring shows the minutes, the side where the coral disc leans shows the hour. A tiger stripe carries the ring.

Weak points: the ring is a heavy minute hand, up to 5.7 g. The maker of the movement gives no limit, 6 g is our own careful one. Try it on the real movement first.

## 6. Eclipse

`src/uzay.js` · desk · 196 × 211 × 87 mm · 8 pieces, 242 g, 3 beds · on the order form: Güneş tutulmalı masa saati

A round orange body with a deep black dial. The orange sun is the hour, a white line the minute. The line also carries a black moon. On the black dial nobody sees it, until it moves in front of the sun and leaves a thin bright ring. The button plays the eclipse at 1:05:27.

Weak points: the moon is only invisible if moon and dial come from the same matte black spool. You line up moon and sun by eye when you push the hands on. The front of the ring needs 0.12 mm layers to look round.

## 7. Squiggle

`src/memphis.js` · desk · 169 × 202 mm, 81 mm deep · 7 pieces, 221 g, 3 beds · on the order form: Kıvrımlı masa saati

Three feet that do not match, a stair for a corner, and a front full of black squiggles. One of them is the second hand. It looks the same after half a turn, so it lies over its own empty bed twice a minute and the pattern is whole.

Weak points: the front is busy, so the time takes a moment to read. The squiggle turns 6 mm above the front, so it only covers its bed when you look from the front.

## 8. Twelve steps

`src/brutalizm.js` · wall · 191 × 200 mm, 57 mm deep · 7 pieces, 245 g, 3 beds · on the order form: Basamaklı duvar saati

A concrete stair goes round the dial, 3 mm higher every hour. There are no numbers, the height counts. At twelve the stair ends in a cliff of 33 mm and starts again at the bottom. The fine lines are the marks that wooden boards leave in concrete.

Weak points: the stair is the longest print of all, about 24 hours for this one part. The clock needs light from the side.

## 9. Domino

`src/glasgow.js` · wall · 158 × 264 mm, 38 mm deep · 8 pieces, 199 g, 4 beds · on the order form: Domino taşlı duvar saati

A tall, dark body like the back of a chair. The hours are twelve domino stones, and their dots are holes. A red slice of exactly 30 degrees turns behind them. On every full hour it fills all dots of one stone and not a single dot of the others.

Weak points: the dots are 3.2 mm wide and almost 4 mm deep, so they look darker in a real room than on the screen. The color set "White room" avoids that. The hour hand is hidden, so you have to pull the front off to reach it. It needs four beds, because the body is taller than one.

## 10. Wedge

`src/konstruktivizm.js` · wall · 221 × 226 mm, 37 mm deep · 8 pieces, 191 g, 3 beds · on the order form: Kamalı duvar saati

Tilted layers, a black square, a white disc and a red wedge. The disc is the hour hand, and a small white pointer on its edge shows the hour. It has a cut in the shape of the wedge. When the wedge, the minute hand, passes over it, it fits with a thin dark line all around. The button plays 7:38:11. In the original poster the wedge stands for one side of a civil war, here it is only a shape.

Weak points: the hour hand is the heaviest of all, up to 6.4 g, and our own limit is 7 g. Its disc is only 0.8 mm thick. If the shaft of the movement has play, the wedge sits a little off.

## 11. Poster

`src/isvicre.js` · wall · 200 × 200 mm, 38 mm deep · 6 pieces, 179 g, 3 beds · on the order form: Poster duvar saati

Black rings on a white page, and a slice is missing in each. The missing slices are red and move: the front edge of the wide one shows the hour, the front edge of the thin one the minute. The thin ring is complete every full hour, both rings at 12:00.

Weak points: you have to learn once that the front edge counts. The thin red piece turns 3 mm above the page, so from the side it does not line up. The white page shows every scratch of the print bed.

## 12. Missing line

`src/destijl.js` · wall · 208 × 207 mm, 37 mm deep · 9 pieces, 169 g, 3 beds · on the order form: Eksik çizgili duvar saati

Planes of color at four depths, held by black bars that pass over and under each other. The two bars through the middle are missing, because they are the hands. The fixed bars that the hands meet stand exactly as high as the hands, so at 12, 3, 6 and 9 o'clock the lines close, also from the side.

Weak points: you set the height of the hands by eye. The grid is 208 mm wide and just fits on a 220 mm bed.

## What is the same in all of them

- Three colors at most, one color per bed, no supports.
- Hour hand under 7 g, minute hand under 6 g, second hand under 1.6 g and balanced. Dragonfly has no second hand.
- Three hole sizes for the hour and the minute hand, because the seller does not give the thickness of the shafts.
- The wall clocks hang on one screw. The hole for it sits above the center of mass, so they find their straight position by themselves.
- You push the hands on by eye. If one is turned a little, or the shaft has play, the moment comes a little early or late.
- `test/clocks/` has a file for each one that measures its idea in the finished parts. An example: at every full hour all dots of one domino stone must be covered by red, and no dot of another.
