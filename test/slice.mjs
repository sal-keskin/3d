// Slices every default part with PrusaSlicer (if installed) and compares its plastic use with the calculator.
import { execFile } from 'node:child_process';
import { readFileSync, mkdirSync, rmSync } from 'node:fs';
import { cpus } from 'node:os';
const [, , dir, tableFile] = process.argv, table = JSON.parse(readFileSync(tableFile));
const tmp = `${dir}/gcode`; rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
const args = ['--export-gcode', '--layer-height', '0.2', '--perimeters', '3', '--fill-density', '15%', '--fill-pattern', 'grid', '--nozzle-diameter', '0.4', '--filament-diameter', '1.75',
  '--filament-density', '1.24', '--skirts', '0', '--bed-shape', '0x0,220x0,220x220,0x220', '--center', '110,110', '--top-solid-layers', '5', '--bottom-solid-layers', '4'];
let bad = 0;
const one = r => new Promise(done => {
  const g = `${tmp}/${r.file.replace('/', '_')}.gcode`;
  execFile('prusa-slicer', [...args, '-o', g, `${dir}/${r.file}`], { maxBuffer: 1e7 }, (err, so, se) => {
    const text = err ? '' : readFileSync(g, 'utf8');
    r.slicer = +(text.match(/filament used \[g\] = ([\d.]+)/)?.[1] ?? NaN);
    r.time = text.match(/estimated printing time \(normal mode\) = (.*)/)?.[1] ?? '';
    r.warn = [...new Set((so + se).split('\n').filter(l => l.trim() && !/=>|exported to|consider enabling|^print warning/i.test(l)))].join(' | ').slice(0, 160);
    done();
  });
});
const queue = [...table];
await Promise.all(Array.from({ length: Math.min(4, cpus().length) }, async () => { while (queue.length) await one(queue.shift()); }));
for (const r of table) {
  const diff = (r.g / r.slicer - 1) * 100;
  if (!(Math.abs(diff) < 18 || Math.abs(r.g - r.slicer) < 0.4)) bad++;
  console.log(`${r.file.padEnd(32)} calc ${r.g.toFixed(1).padStart(6)} g   slicer ${String(r.slicer).padStart(6)} g  ${diff.toFixed(0).padStart(4)}%  ${r.time.padEnd(12)} ${r.warn}`);
}
const sum = k => table.reduce((s, r) => s + r[k] * r.qty, 0);
console.log(`Total calc ${sum('g').toFixed(0)} g, slicer ${sum('slicer').toFixed(0)} g`);
process.exit(bad ? 1 : 0);
