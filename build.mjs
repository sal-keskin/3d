// Bundles everything (code, styles, geometry engine) into one index.html that also works offline.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
// ID=name OUT=page.html builds a page that holds only src/name.js (its default export), to try a new model before it is in src/list.js
const { ID, OUT = ID ? `draft-${ID}.html` : 'index.html' } = process.env;
const draft = { name: 'draft', setup(b) { if (ID) b.onLoad({ filter: /src[\\/]list\.js$/ }, () => ({ contents: `import m from './${ID}.js'; export const MODELS = [m];`, loader: 'js' })); } };
const r = await build({
  plugins: [draft],
  entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'esm', target: 'es2022',
  loader: { '.wasm': 'binary' }, external: ['node:*', 'module', 'fs', 'path', 'url'], legalComments: 'none',
});
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const html = readFileSync('src/page.html', 'utf8')
  .replace('/*CSS*/', () => readFileSync('src/style.css', 'utf8'))
  .replace('/*JS*/', () => js);
writeFileSync(OUT, html);
console.log(`${OUT} ${(html.length / 1e6).toFixed(2)} MB`);
