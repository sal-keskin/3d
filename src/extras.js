// Bought things the clock family builds on: magnets, the Mi monitor, the IKEA frame, a screw in the wall. Sizes, cut-outs and shop texts.
import { cyl, circle, box, union } from './kit.js';
import { rect } from './shapes.js';

// Mi Temperature and Humidity Monitor 2 (LYWSD03MMC): 43 × 43 × 12.5 mm in the manual. The window, the corners and the air holes are measured in its pictures
export const MONITOR = { w: 43, d: 12.5, window: 28.2, corner: 5, pocket: 43.5, deep: 12.8, lip: 32, grams: 18 };
// SANNAHED 21 × 30: 230 × 320 × 60 outside. IKEA gives no inner sizes: the opening is measured in its front photo, the depth comes from a maker's 25 × 25 insert
export const FRAME = { w: 230, h: 320, d: 60, open: [199, 289], pocket: [211, 301], lip: 5, pane: 1.5, room: 43, use: 40, board: 3 };
export const MAGNET = { r: 5, t: 3 };                                                                             // 10 × 3 mm disc
export const SCREW = { r: 2, head: 4, t: 2.6, out: 3 };                                                           // 4 mm wood screw, its head stands 3 mm off the wall

const rounded = (w, h, r) => rect(-w / 2, w / 2, -h / 2, h / 2).offset(-r, 'Round', 2, 48).offset(r, 'Round', 2, 48);
export { rounded };
// Pocket for the monitor, front of the monitor at z = 0, open to the back. Its front window goes through `lip` mm of plastic
export const monitorPocket = (lip, back = 40) => rounded(MONITOR.pocket, MONITOR.pocket, 3.5).extrude(back).translate(0, 0, -back).add(rounded(MONITOR.lip, MONITOR.lip, 2.5).extrude(lip + 1).translate(0, 0, -0.5));
// Keyhole for a screw or nail: goes through a plate 2 to 3 mm thick with at least 5 mm of free space behind it. The screw ends up at the origin
export const keyhole = (drop = 10) => circle(4.75).translate(0, -drop).add(rect(-2.25, 2.25, -drop, 0)).add(circle(2.25));
export const magnetHole = press => circle(MAGNET.r + 0.1 + press);

export const magnetBought = (at, away) => ({ kind: 'magnet', ...MAGNET, at, away });
export const monitorBought = (at, away) => ({ kind: 'monitor', ...MONITOR, at, away });
export const screwBought = (at, away) => ({ kind: 'screw', ...SCREW, at, away });

export const SHOP = {
  magnets: n => ({ name: `${n} magnets, 10 × 3 mm`, detail: 'Neodymium discs. Glue them in well: loose magnets are dangerous for children', tr: 'neodyum mıknatıs 10x3 mm yuvarlak', grams: n * 1.8 }),
  grip: { name: 'Thin silicone sheet or clear anti-slip tape', detail: 'About 0.5 mm thick, over the magnets. It stops the clock from sliding down the door', tr: 'yapışkanlı silikon levha 0,5 mm şeffaf', grams: 1 },
  monitor: { name: '1 Mi Temperature and Humidity Monitor 2', detail: 'Model LYWSD03MMC, 43 × 43 × 12.5 mm. Look-alikes have other sizes, so measure yours before you order the print', tr: 'Xiaomi Mi Sıcaklık ve Nem Ölçer 2 LYWSD03MMC', grams: 18 },
  coin: { name: '1 CR2032 battery', detail: 'For the monitor. The manual says it is not in the box', tr: 'CR2032 pil', grams: 3 },
  frame: { name: '1 IKEA SANNAHED frame, white, 21 × 30 cm', detail: 'Article 504.591.14, 6 cm deep', tr: 'SANNAHED çerçeve beyaz 21x30 cm', grams: 850 },
  screw: { name: '1 screw, 4 × 40 mm, and a 6 mm plug', detail: 'A steel nail also works. Leave the head 3 mm off the wall', tr: '4x40 sunta vidası 6 mm dübel', grams: 0 },
  glue: { name: 'Super glue', detail: 'For the magnets and one drop for the second hand', tr: 'süper yapıştırıcı', grams: 0 },
};

// Solids for the collision checks
export const EXTRA_SOLID = {
  magnet: b => cyl(b.t, b.r),
  monitor: b => rounded(b.w, b.w, b.corner).extrude(b.d).translate(0, 0, -b.d),
  screw: b => cyl(b.out + 0.2, b.r).translate(0, 0, -b.out).add(cyl(b.t, b.head)),
  frame: b => { const [ow, oh] = b.open, [pw, ph] = b.pocket, H = v => v / 2; return union([
    box(-H(b.w), H(b.w), -H(b.h), H(b.h), -b.d, 0).subtract(union([box(-H(ow), H(ow), -H(oh), H(oh), -b.d - 1, 1), box(-H(pw), H(pw), -H(ph), H(ph), -b.d - 1, -b.lip)])),
    box(-H(pw), H(pw), -H(ph), H(ph), -b.lip - b.pane, -b.lip), box(-H(pw), H(pw), -H(ph), H(ph), -b.lip - b.pane - b.room - b.board, -b.lip - b.pane - b.room)]); },
};
