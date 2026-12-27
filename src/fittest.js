import { Matrix4 } from 'three';
import { cyl, poly, union } from './kit.js';

export const fittest = {
  id: 'fittest',
  title: 'Fit test',
  tagline: 'Print this first. It shows which gaps your printer needs.',
  colors: [['Bar', '#d3271b']],
  params: [{ key: 'rod', label: 'Axle rod diameter', unit: 'mm', min: 2, max: 4, step: 0.1, value: 3, group: 'Match your parts' }],
};

export const FIT_GAPS = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3];

export function buildFittest(p) {
  const pitch = 11, n = FIT_GAPS.length, L = pitch * n, y = 3.4;
  let bar = poly([[0, -8], [L, -8], [L, 8], [0, 8]]).offset(-2, 'Round', 2, 32).offset(2, 'Round', 2, 32).extrude(5);
  const cuts = [];
  FIT_GAPS.forEach((gap, i) => {
    const x = pitch * (i + 0.5);
    cuts.push(cyl(12, p.rod / 2 + gap).translate(x, y, -1));
    for (let k = 0; k <= i; k++) cuts.push(cyl(1, 0.75).translate(x + (k % 4 - (Math.min(i, k < 4 ? 3 : i - 4)) / 2) * 2.1, -3 - Math.floor(k / 4) * 2.4, 4.2));
  });
  bar = bar.subtract(union(cuts));
  return {
    parts: [{ id: 'fitbar', name: 'Fit test bar', qty: 1, color: 'a', solid: bar, print: m => m }],
    inst: [{ part: 'fitbar', at: () => new Matrix4().makeTranslation(-L / 2, 0, 0), away: [0, 0, 0] }],
    bought: FIT_GAPS.map((_, i) => ({ kind: 'rod', r: p.rod / 2, len: 20, at: s => new Matrix4().makeTranslation(pitch * (i + 0.5) - L / 2, y, 13 - 6 * Math.max(0, Math.sin(s.a - i * 0.45))).multiply(new Matrix4().makeRotationX(Math.PI / 2)), away: [0, 0, 0] })),
    shopping: [{ name: `Your ${p.rod} mm rod`, detail: 'Use it to try each hole', tr: `${p.rod} mm çelik mil`, grams: 0 }],
    motion: { duration: 8, start: 2.4, at: t => ({ a: t / 8 * 2 * Math.PI }), label: () => 'Trying each hole' },
    steps: ['Print the bar flat, dots facing up.', 'Push your rod into each hole.', 'The hole where the rod spins freely gives you the gap for moving parts.', 'The tightest hole you can still push it into gives you the gap for tight parts.', 'Type both numbers into the buggy and the carousel.'],
    facts: () => [
      ['Holes', `${n}, marked with 1 to ${n} dots`],
      ...FIT_GAPS.map((g, i) => [`${i + 1} dot${i ? 's' : ''}`, `gap ${g.toFixed(2)} mm`]),
    ],
  };
}
