import wasmBinary from 'manifold-3d/manifold.wasm';
import { initKit } from './kit.js';
import { MODELS, defaults, buildModel, arrange } from './models.js';
import { MATERIALS, plasticVolume, grams, filamentMetres } from './mass.js';
import { stl, threeMF, zip } from './export.js';
import { createScene } from './scene.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'motion-lab-1';
const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
const state = {
  id: MODELS.some(m => m.id === location.hash.slice(1)) ? location.hash.slice(1) : 'buggy',
  view: 'assembled',
  params: Object.fromEntries(MODELS.map(m => [m.id, clean(m, saved.params?.[m.id])])),
  print: { material: 'PLA', walls: 3, infill: 15, ...saved.print },
  colors: Object.fromEntries(MODELS.map(m => [m.id, m.colors.map(([, c], i) => /^#[0-9a-f]{6}$/.test(saved.colors?.[m.id]?.[i]) ? saved.colors[m.id][i] : c)])),
};
if (!MATERIALS[state.print.material]) state.print.material = 'PLA';
function clean(m, old = {}) {                                    // keep saved values only where they are still valid
  const v = defaults(m);
  for (const p of m.params) {
    const o = old[p.key];
    if (p.text ? typeof o === 'string' && o.length <= p.text : p.options ? p.options.some(x => x[0] === o) : typeof o === 'number' && o >= p.min && o <= p.max) v[p.key] = o;
  }
  return v;
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ params: state.params, print: state.print, colors: state.colors })); } catch { /* private window */ } };
const def = () => MODELS.find(m => m.id === state.id);

let model = null, plates = [], time = 0, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches, picked = null;
const scene = createScene($('stage'), { onPick: id => pick(id === picked ? null : id, true), covered: () => {
  const s = $('stage').getBoundingClientRect();
  return [document.querySelector('.stage header').getBoundingClientRect().bottom - s.top, s.bottom - $('transport').getBoundingClientRect().top];
} });

// ---- Building -------------------------------------------------------------
const pause = () => new Promise(r => setTimeout(r));
let busy = false, again = null;
async function rebuild(reframe) {
  if (busy) { again = again || reframe || 'same'; return; }
  busy = true; $('busy').hidden = false;
  try {
    do {
      const fresh = reframe === true || again === true; again = null; reframe = null;
      const d = def(), id = state.id;
      const next = await buildModel(d, state.params[id], { walls: state.print.walls, pause });
      if (id !== state.id) { again = true; continue; }
      model = next; plates = arrange(model.parts);
      if (fresh) { time = model.motion.start; $('time').max = model.motion.duration; }
      $('v-inside').parentElement.hidden = !model.inside;
      if (state.view === 'inside' && !model.inside) { state.view = 'assembled'; $('v-assembled').checked = true; }
      scene.setModel(id, model, plates);
      scene.pose(time);
      if (fresh) scene.setView(state.view, true); else if (state.view === 'bed') scene.setView('bed');
      showResults(); $('error').hidden = true;
    } while (again);
  } catch (e) {
    console.error(e);
    $('error').textContent = 'This combination of sizes does not work. Undo the last change or reset the sizes.'; $('error').hidden = false;
  }
  busy = false; $('busy').hidden = true;
}
let timer; const later = () => { clearTimeout(timer); timer = setTimeout(() => rebuild(), 220); };

// ---- Controls -------------------------------------------------------------
const fill = el => el.style.setProperty('--p', `${(el.value - el.min) / (el.max - el.min) * 100}%`);
const show = (p, v) => `${+(+v).toFixed(2)}${p.unit ? ` ${p.unit}` : ''}`;
function drawParams() {
  const d = def(), v = state.params[d.id], groups = [...new Set(d.params.map(p => p.group))];
  $('title').textContent = d.title; $('tagline').textContent = d.tagline;
  $('params').innerHTML = groups.map(g => `<fieldset><legend>${esc(g)}</legend>${d.params.filter(p => p.group === g).map(p => p.text
    ? `<div class="field"><label for="p-${p.key}">${esc(p.label)}</label><input type="text" id="p-${p.key}" data-key="${p.key}" maxlength="${p.text}" autocomplete="off" spellcheck="false" value="${esc(v[p.key])}"></div>` : p.options
    ? `<div class="field"><span id="l-${p.key}">${esc(p.label)}</span><div class="seg" role="radiogroup" aria-labelledby="l-${p.key}">${p.options.map(([k, n]) => `<label><input type="radio" id="p-${p.key}-${k}" name="p-${p.key}" value="${k}" data-key="${p.key}"${v[p.key] === k ? ' checked' : ''}><span>${esc(n)}</span></label>`).join('')}</div></div>`
    : `<div class="field"><label for="p-${p.key}">${esc(p.label)}</label><output id="o-${p.key}" for="p-${p.key}">${show(p, v[p.key])}</output><input type="range" id="p-${p.key}" data-key="${p.key}" min="${p.min}" max="${p.max}" step="${p.step}" value="${v[p.key]}" aria-valuetext="${show(p, v[p.key])}"></div>`).join('')}</fieldset>`).join('');
  $('params').querySelectorAll('input[type=range]').forEach(fill);
  $('colors').innerHTML = d.colors.map(([name], i) => `<label class="swatch"><input type="color" data-color="${i}" value="${state.colors[d.id][i]}"><span>${esc(name)}</span></label>`).join('');
  dye();
}
function dye() {
  const c = state.colors[state.id];
  scene.plastics(c.length > 1 ? c : [c[0], c[0]]); c.forEach((v, i) => document.documentElement.style.setProperty(`--c${i}`, v));
}
$('colors').addEventListener('input', e => { state.colors[state.id][+e.target.dataset.color] = e.target.value; dye(); save(); });
$('params').addEventListener('input', e => {
  const p = def().params.find(q => q.key === e.target.dataset.key); if (!p) return;
  const v = p.text || p.options ? e.target.value : +e.target.value;
  state.params[state.id][p.key] = v;
  if (!p.text && !p.options) { fill(e.target); $(`o-${p.key}`).textContent = show(p, v); e.target.setAttribute('aria-valuetext', show(p, v)); }
  save(); later();
});
$('reset').addEventListener('click', () => { state.params[state.id] = defaults(def()); state.colors[state.id] = def().colors.map(c => c[1]); save(); drawParams(); rebuild(true); });

$('models').innerHTML = MODELS.map(m => `<label><input type="radio" name="model" id="m-${m.id}" value="${m.id}"${m.id === state.id ? ' checked' : ''}><span>${esc(m.tab || m.title)}</span></label>`).join('');
function openModel(id) {
  if (id === state.id && model) return;
  state.id = id; picked = null; scene.highlight(null); $(`m-${id}`).checked = true;
  drawParams(); rebuild(true);
}
$('models').addEventListener('change', e => { openModel(e.target.value); history.replaceState(null, '', `#${e.target.value}`); });
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (MODELS.some(m => m.id === id)) openModel(id); });
$('views').addEventListener('change', e => { state.view = e.target.value; scene.setView(state.view); for (const k of ['play', 'time']) $(k).disabled = state.view === 'bed'; });

const drawPlay = () => { $('play').textContent = playing ? 'Pause' : 'Play'; };
$('play').addEventListener('click', () => { playing = !playing; drawPlay(); });
$('time').addEventListener('input', e => { playing = false; drawPlay(); time = +e.target.value; });
$('home').addEventListener('click', () => scene.frame());

$('material').value = state.print.material;
for (const k of ['walls', 'infill']) { const el = $(k); el.value = state.print[k]; }
const drawPrint = () => { for (const [k, u] of [['walls', ''], ['infill', '%']]) { fill($(k)); $(`o-${k}`).textContent = state.print[k] + u; } };
$('material').addEventListener('change', e => { state.print.material = e.target.value; save(); showResults(); });
$('infill').addEventListener('input', e => { state.print.infill = +e.target.value; drawPrint(); save(); showResults(); });
$('walls').addEventListener('input', e => { state.print.walls = +e.target.value; drawPrint(); save(); later(); });

// ---- Results ----------------------------------------------------------------
const g1 = n => n < 10 ? n.toFixed(1) : Math.round(n).toString();
function showResults() {
  if (!model) return;
  const { material, infill } = state.print;
  let volume = 0, printed = 0, plastic = 0;
  const rows = model.parts.map(p => {
    const mm3 = plasticVolume(p.stats, infill / 100), m = p.material || material, g = grams(mm3, m);
    volume += p.stats.volume * p.qty; printed += g * p.qty; plastic += mm3 * p.qty;
    return `<tr data-id="${p.id}"${p.id === picked ? ' class="on"' : ''}><th scope="row"><i class="dot ${p.color}"></i><button class="link" data-pick="${p.id}" aria-pressed="${p.id === picked}">${esc(p.name)}</button><small>${p.qty} × · ${p.size.map(n => Math.round(n)).join(' × ')} mm${p.note ? ` · ${esc(p.note)}` : ''}</small></th><td>${(p.stats.volume / 1000).toFixed(1)}</td><td>${g1(g)}</td><td><button class="mini" data-stl="${p.id}" aria-label="Download ${esc(p.name)} as STL">STL</button></td></tr>`;
  });
  $('parts').innerHTML = rows.join('');
  const extra = model.shopping.reduce((s, b) => s + b.grams, 0);
  $('total').textContent = g1(printed + extra);
  $('sums').innerHTML = [['Printed parts', `${g1(printed)} g`], ['Added parts', extra ? `${g1(extra)} g` : 'none'], ['Solid volume', `${(volume / 1000).toFixed(1)} cm³`], ['Filament', `${filamentMetres(plastic).toFixed(1)} m`]]
    .map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('facts').innerHTML = model.facts(printed + extra).map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('');
  $('shop').innerHTML = model.shopping.map(b => `<li><strong>${esc(b.name)}</strong><span>${esc(b.detail)}</span>${b.tr ? `<button class="copy" data-copy="${esc(b.tr)}" lang="tr">${esc(b.tr)}</button>` : ''}</li>`).join('');
  $('steps').innerHTML = model.steps.map(s => `<li>${esc(s)}</li>`).join('');
  const names = plates.map(plateName);
  $('plates').textContent = plates.length === 1 ? 'Everything fits on one 220 × 220 mm bed.' : `${plates.length} beds of 220 × 220 mm, one color each: ${names.join(', ').toLowerCase()}. No filament swaps.`;
  $('save3mf').textContent = plates.length === 1 ? 'Print file (3MF)' : `Print files (${plates.length} × 3MF)`;
}
const plateName = q => q.material ? `${q.material} parts` : def().colors[q.color === 'a' ? 0 : 1][0];
function pick(id, scroll) {
  picked = id; scene.highlight(id);
  for (const tr of $('parts').children) { const on = tr.dataset.id === id; tr.classList.toggle('on', on); tr.querySelector('[data-pick]').setAttribute('aria-pressed', on); if (on && scroll && matchMedia('(min-width: 860px)').matches) tr.scrollIntoView({ block: 'nearest' }); }
}

// ---- Files ------------------------------------------------------------------
const hosted = window.claude?.use ? window.claude.use('downloads').catch(() => null) : null;   // inside claude.ai, files go through the host
async function give(filename, data) {
  const say = t => { $('note').textContent = t; };
  if (hosted) {
    const dl = await hosted;
    if (!dl) return say('Downloads are off in this view. Use the files in the repository instead.');
    try { await dl.save({ filename, data }); say(`${filename} saved.`); }
    catch (e) { say(e.code === 'declined' ? 'Download cancelled.' : `Could not save the file (${e.code || 'unknown'}).`); }
    return;
  }
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([data]));
  a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
  say(`${filename} downloaded.`);
}
const partFile = p => `${state.id}-${p.id}_x${p.qty}.stl`;
$('parts').addEventListener('click', e => {
  const s = e.target.closest('[data-stl]'), k = e.target.closest('[data-pick]');
  if (s) { const p = model.parts.find(q => q.id === s.dataset.stl); give(partFile(p), stl([{ mesh: p.bed }])); }
  else if (k) pick(k.dataset.pick === picked ? null : k.dataset.pick);
});
$('save3mf').addEventListener('click', () => {
  if (!model) return;
  const parts = model.parts.map(p => ({ name: p.name, mesh: p.bed })), files = plates.map(q => threeMF(parts, q.items));
  if (files.length === 1) give(`${state.id}.3mf`, files[0]);
  else give(`${state.id}-beds.zip`, zip(Object.fromEntries(files.map((f, i) => [`${state.id}-bed-${i + 1}-${plateName(plates[i]).toLowerCase().replace(/[^a-z]+/g, '-')}.3mf`, f]))));
});
$('savestl').addEventListener('click', () => { if (model) give(`${state.id}-stl.zip`, zip(Object.fromEntries(model.parts.map(p => [partFile(p), stl([{ mesh: p.bed }])])))); });
$('shop').addEventListener('click', async e => {
  const b = e.target.closest('[data-copy]'); if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.copy); b.classList.add('done'); setTimeout(() => b.classList.remove('done'), 1200); } catch { /* text stays selectable */ }
});

// ---- Colours follow the page theme --------------------------------------------
function paint() {
  const probe = $('probe'), get = v => { probe.style.color = `var(${v})`; return getComputedStyle(probe).color; };
  scene.colours({ stage: get('--stage'), road: get('--road'), dash: get('--dash') });
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paint);
new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

// ---- Go -------------------------------------------------------------------------
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (model) {
    if (playing && state.view !== 'bed') time = (time + dt * (document.hidden ? 0 : 1)) % model.motion.duration;
    const el = $('time'); if (Math.abs(el.value - time) > 0.02) { el.value = time; }
    fill(el);
    const label = model.motion.label(time); if ($('phase').textContent !== label) $('phase').textContent = label;
    scene.tick(time, dt);
  }
  requestAnimationFrame(loop);
}
drawParams(); drawPrint(); drawPlay(); paint(); scene.resize();
initKit({ wasmBinary }).then(() => rebuild(true)).then(() => { requestAnimationFrame(loop); document.body.dataset.ready = '1'; })
  .catch(e => { console.error(e); $('busy').hidden = true; $('error').hidden = false; $('error').textContent = 'This browser could not start the 3D engine. Try a recent version of Chrome, Firefox or Safari.'; });
window.motionLab = { state, get model() { return model; }, seek: t => { playing = false; drawPlay(); time = t; } };
