// Every object in the viewer, in the order of the tabs. A model file exports its definition (texts, colors, sizes) and a build(params) function
import { buggy, buildBuggy } from './buggy.js';
import { carousel, buildCarousel } from './carousel.js';
import { music, buildMusic } from './music.js';
import { pencil, buildPencil } from './pencil.js';
import { clock, buildClock } from './clock.js';
import ghost from './ghost.js';
import harlequin from './harlequin.js';
import setback from './setback.js';
import daisy from './daisy.js';
import cuckoo from './cuckoo.js';
import lowsun from './lowsun.js';
import pierrot from './pierrot.js';
import { fittest, buildFittest } from './fittest.js';

export const MODELS = [
  { ...buggy, build: buildBuggy },
  { ...carousel, build: buildCarousel },
  { ...music, build: buildMusic },
  { ...pencil, build: buildPencil },
  { ...clock, build: buildClock },
  harlequin,
  lowsun,
  cuckoo,
  daisy,
  setback,
  ghost,
  pierrot,
  { ...fittest, build: buildFittest },
];
