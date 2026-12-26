// Bundles everything (code, styles, geometry engine) into one index.html that also works offline.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const r = await build({
  entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'esm', target: 'es2022',
  loader: { '.wasm': 'binary' }, external: ['node:*', 'module', 'fs', 'path', 'url'], legalComments: 'none',
});
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const html = readFileSync('src/page.html', 'utf8')
  .replace('/*CSS*/', () => readFileSync('src/style.css', 'utf8'))
  .replace('/*JS*/', () => js);
writeFileSync('index.html', html);
console.log(`index.html ${(html.length / 1e6).toFixed(2)} MB`);
