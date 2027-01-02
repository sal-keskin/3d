import wasmBinary from 'manifold-3d/manifold.wasm';
import { initKit } from './kit.js';
import { MODELS, defaults, buildModel, arrange } from './models.js';
import { MATERIALS, plasticVolume, grams, filamentMetres } from './mass.js';
import { stl, threeMF, zip } from './export.js';
import { createScene } from './scene.js';
import { createPlayer } from './sound.js';
import { orderOf, packOrder } from './order.js';
import { createCamera } from './picture.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'motion-lab-1';
const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
const linked = () => MODELS.find(m => m.id === location.hash.slice(1))?.id;
const state = {
  id: linked() || 'buggy',
  view: 'assembled',
  params: Object.fromEntries(MODELS.map(m => [m.id, clean(m, saved.params?.[m.id])])),
  print: { material: 'PLA', walls: 3, infill: 15 },
  colors: Object.fromEntries(MODELS.map(m => [m.id, m.colors.map(([, c], i) => /^#[0-9a-f]{6}$/.test(saved.dyes?.[m.id]?.[i]) ? saved.dyes[m.id][i] : c)])),
};
if (Object.hasOwn(MATERIALS, saved.print?.material)) state.print.material = saved.print.material;
for (const k of ['walls', 'infill']) { const v = saved.print?.[k]; if (typeof v === 'number' && v >= $(k).min && v <= $(k).max) state.print[k] = v; }
function clean(m, old) {                                         // keep saved values only where they are still valid
  const v = defaults(m);
  for (const p of m.params) {
    const o = old?.[p.key];
    if (p.options ? p.options.some(x => x[0] === o) : typeof o === 'number' && o >= p.min && o <= p.max) v[p.key] = o;
  }
  return v;
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ params: state.params, print: state.print, dyes: state.colors, recent })); } catch { /* private window */ } };
const def = () => MODELS.find(m => m.id === state.id);

let run = null, asked = false, held = false;                           // `run`: the hands are on their way to the moment of this clock. `asked`: that was wanted before the clock was ready. `held`: only this button stopped the motion
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let model = null, plates = [], order = null, time = 0, playing = !calm.matches, picked = null;
const player = createPlayer();
const scene = createScene($('stage'), { onPick: id => pick(id === picked ? null : id, true), covered: () => {                    // how far the controls reach into the picture. On a low screen they stand beside it
  const s = $('stage').getBoundingClientRect(), h = document.querySelector('.stage header').getBoundingClientRect(), t = $('transport').getBoundingClientRect(), beside = h.width < s.width * 0.6;
  return beside ? { top: 0, right: 0, bottom: 0, left: h.right - s.left } : { top: h.bottom - s.top, right: 0, bottom: s.bottom - t.top, left: 0 };
} });

// ---- Building -------------------------------------------------------------
const pause = () => new Promise(r => setTimeout(r));
let busy = false, again = null, shown = null, broken = false, timer;              // `again`: a newer wish waits, 'open' for another object or a reset, 'size' for a change. `shown`: id of the object in the picture
async function rebuild() {
  clearTimeout(timer); timer = null;
  if (busy || !again) return;
  busy = true; $('busy').textContent = 'Building the parts…';
  while (again && !timer) {
    const fresh = again === 'open', d = def(), id = d.id; again = null;
    try {
      const next = await buildModel(d, state.params[id], { walls: state.print.walls, pause: async () => { await pause(); if (again) throw new Error('old'); } });      // stop as soon as something newer is wanted
      model = next; shown = id; plates = arrange(model.parts);
      if (fresh) { time = model.motion.start; $('time').step = model.motion.step || 0.01; $('time').max = model.motion.duration; if (held) { held = false; playing = true; drawPlay(); } }
      $('v-inside').parentElement.hidden = !model.inside;
      if (state.view === 'inside' && !model.inside) { state.view = 'assembled'; $('v-assembled').checked = true; }
      $('sound').hidden = !player.load(model);
      scene.setModel(id, model, plates); paint(); dye();
      scene.pose(time);
      if (fresh) scene.setView(state.view, true); else scene.refit();
      showResults(); broken = false; $('error').hidden = true;
      if (asked && !again) toMoment();
    } catch (e) {
      if (again) { if (fresh) again = 'open'; continue; }
      console.error(e); broken = true;
      $('error').textContent = 'This combination of sizes does not work. Undo the last change or reset the sizes.'; $('error').hidden = false;
    }
    document.body.toggleAttribute('data-stale', shown !== state.id);
  }
  busy = false; if (!timer) $('busy').textContent = '';
}
const wish = kind => { if (again !== 'open') again = kind; };
const later = (kind = 'size', wait = 220) => { wish(kind); $('busy').textContent = 'Building the parts…'; clearTimeout(timer); timer = setTimeout(rebuild, wait); };
// Files are made from the finished parts, never from the object that was there before
async function settled() {
  if (busy || again) $('note').textContent = 'Building the parts first…';
  while (busy || again) await new Promise(r => setTimeout(r, 60));
  if (broken || !model) $('note').textContent = 'These sizes do not work. Reset them first.'; else if ($('note').textContent.startsWith('Building')) $('note').textContent = '';
  return !broken && !!model;
}

// ---- Controls -------------------------------------------------------------
const fill = el => el.style.setProperty('--p', `${(el.value - el.min) / (el.max - el.min) * 100}%`);
const show = (p, v) => `${+(+v).toFixed(2)}${p.unit ? ` ${p.unit}` : ''}`;
function drawParams() {
  const d = def(), v = state.params[d.id], groups = [...new Set(d.params.map(p => p.group))];
  $('moment').hidden = !d.moment; $('moment').textContent = d.moment?.label || ''; run = null; asked = false; $('said').textContent = '';
  $('school').hidden = !d.school; $('school').textContent = d.school || '';
  $('title').textContent = d.title; $('tagline').textContent = d.tagline; document.title = `${d.title} · Motion Lab`;
  $('params').innerHTML = groups.map(g => `<fieldset><legend>${esc(g)}</legend>${d.params.filter(p => p.group === g).map(p => p.options
    ? `<div class="field"><span id="l-${p.key}">${esc(p.label)}</span><div class="seg" role="radiogroup" aria-labelledby="l-${p.key}">${p.options.map(([k, n]) => `<label><input type="radio" id="p-${p.key}-${k}" name="p-${p.key}" value="${k}" data-key="${p.key}"${v[p.key] === k ? ' checked' : ''}><span>${esc(n)}</span></label>`).join('')}</div></div>`
    : `<div class="field"><label for="p-${p.key}">${esc(p.label)}</label><output id="o-${p.key}" for="p-${p.key}">${show(p, v[p.key])}</output><input type="range" id="p-${p.key}" data-key="${p.key}" min="${p.min}" max="${p.max}" step="${p.step}" value="${v[p.key]}" aria-valuetext="${show(p, v[p.key])}"></div>`).join('')}</fieldset>`).join('');
  $('params').querySelectorAll('input[type=range]').forEach(fill);
  $('palettes').hidden = !d.palettes;
  $('palettes').innerHTML = (d.palettes || []).map(([name, list], i) => `<label class="palette"><input type="radio" name="palette" value="${i}"><span><i class="bands">${list.map(c => `<i style="background:${c}"></i>`).join('')}</i>${esc(name)}</span></label>`).join('');
  $('colors').innerHTML = d.colors.map(([name], i) => `<label class="swatch"><input type="color" data-color="${i}" value="${state.colors[d.id][i]}"><span>${esc(name)}</span></label>`).join('');
  dye();
}
function dye() {
  const c = state.colors[state.id];
  if (shown === state.id) { scene.plastics(c); c.forEach((v, i) => document.documentElement.style.setProperty(`--c${i}`, v)); }      // the object before keeps its colors until the new one is ready
  $('palettes').querySelectorAll('input').forEach((el, i) => { el.checked = def().palettes[i][1].every((v, k) => v === c[k]); });   // no set is marked once a color is changed by hand
}
$('palettes').addEventListener('change', e => {
  state.colors[state.id] = [...def().palettes[+e.target.value][1]];
  $('colors').querySelectorAll('input').forEach((el, i) => { el.value = state.colors[state.id][i]; });
  dye(); save(); showOrder();
});
$('colors').addEventListener('input', e => { state.colors[state.id][+e.target.dataset.color] = e.target.value; dye(); save(); showOrder(); });
$('params').addEventListener('input', e => {
  const p = def().params.find(q => q.key === e.target.dataset.key); if (!p) return;
  const v = p.options ? e.target.value : +e.target.value;
  state.params[state.id][p.key] = v;
  if (!p.options) { fill(e.target); $(`o-${p.key}`).textContent = show(p, v); e.target.setAttribute('aria-valuetext', show(p, v)); }
  save(); later();
});
$('reset').addEventListener('click', () => { state.params[state.id] = defaults(def()); state.colors[state.id] = def().colors.map(c => c[1]); save(); drawParams(); again = 'open'; rebuild(); });

// Objects of one family share a tab, and a second row picks one of them
const FAMILIES = { clock: 'Clocks', school: 'Design schools' }, tabs = MODELS.filter((m, i) => !m.family || MODELS.findIndex(q => q.family === m.family) === i);
const chip = (name, id, value, text, on) => `<label><input type="radio" name="${name}" id="${id}" value="${value}"${on ? ' checked' : ''}><span>${esc(text)}</span></label>`;
const recent = { ...saved.recent };                                    // the last one opened in every family
$('models').innerHTML = tabs.map(m => chip('model', `m-${m.family || m.id}`, m.family || m.id, FAMILIES[m.family] || m.tab || m.title, false)).join('');
function drawTabs() {
  const d = def(), kin = d.family ? MODELS.filter(m => m.family === d.family) : [], row = $('styles');
  $(`m-${d.family || d.id}`).checked = true; row.hidden = !kin.length;
  if (row.dataset.family !== (d.family || '')) { row.dataset.family = d.family || ''; row.innerHTML = kin.map(m => chip('style', `s-${m.id}`, m.id, m.tab || m.title, false)).join(''); }
  if (d.family) { recent[d.family] = d.id; $(`s-${d.id}`).checked = true; }
  ['models', 'styles'].forEach(reveal);
}
const reveal = id => {                                                  // by hand, because scrollIntoView also moves the page in browsers that do not know its `container`
  const row = $(id), on = row.querySelector(':checked')?.parentElement; if (!on) return;
  const a = row.getBoundingClientRect(), b = on.getBoundingClientRect(), edge = 40, left = b.left - a.left - edge, right = b.right - a.right + edge;      // `edge`: a faded tab is not in sight
  row.scrollLeft += left < 0 ? left : Math.max(0, Math.min(left, right));
};
const narrower = new ResizeObserver(list => list.forEach(e => reveal(e.target.id)));          // a row that gets narrower keeps the chosen tab in sight
for (const id of ['models', 'styles']) narrower.observe($(id));
function openModel(id) {
  if (id === state.id) return;
  state.id = id; picked = null; scene.highlight(null); document.body.toggleAttribute('data-stale', shown !== id);
  drawTabs(); drawParams(); later('open', 120); save();               // a short wait, so arrow keys can run along the row
}
let address;
const go = id => { openModel(id); clearTimeout(address); address = setTimeout(() => { try { history.replaceState(null, '', `#${id}`); } catch { /* not allowed here */ } }, 150); };                  // not at every step of an arrow key that is held down: browsers stop such changes
$('models').addEventListener('change', e => { const kin = MODELS.filter(m => m.family === e.target.value); go(kin.length ? (kin.find(m => m.id === recent[e.target.value]) || kin[0]).id : e.target.value); });
$('styles').addEventListener('change', e => go(e.target.value));
addEventListener('hashchange', () => { clearTimeout(address); openModel(linked() || (location.hash.length > 1 ? state.id : 'buggy')); });
$('views').addEventListener('change', e => { state.view = e.target.value; scene.setView(state.view); for (const k of ['play', 'time', 'sound', 'moment']) $(k).disabled = state.view === 'bed'; });

document.addEventListener('visibilitychange', () => { if (document.hidden) player.tick(time, false); });
const drawPlay = () => { $('play').textContent = playing ? 'Pause' : 'Play'; };
const byHand = () => { run = null; held = false; $('said').textContent = ''; };
$('play').addEventListener('click', () => { byHand(); playing = !playing; drawPlay(); });
$('time').addEventListener('input', e => { byHand(); playing = false; drawPlay(); time = +e.target.value; });
// Some clocks show their idea only at certain times. The button turns the hands to a little before such a moment, runs up to it and stops there
function toMoment() {
  asked = !model || shown !== state.id; if (asked) return;            // it starts as soon as the clock is there
  const { from, at } = def().moment, all = model.motion.duration;
  held ||= playing; playing = false; drawPlay(); $('said').textContent = '';
  if (state.view === 'inside' && model.look?.inside?.[1] > 0) $('v-assembled').click();       // nobody sees the hands from behind
  if (calm.matches) { time = at % all; arrived(); }
  else run = { t: 0, start: time, lead: (from - time + all * 1.5) % all - all / 2, way: (at - from + all) % all };
}
$('moment').addEventListener('click', toMoment);
const arrived = () => { run = null; requestAnimationFrame(() => { $('said').textContent = `The hands stand at ${model.motion.label(time)} now.`; }); };     // for people who do not see the hands
const soft = k => k * k * (3 - 2 * k);
function towards(dt) {
  run.t += dt; const a = Math.min(1, run.t / 1.2), b = Math.min(1, Math.max(0, (run.t - 1.4) / 7)), all = model.motion.duration;
  time = (run.start + run.lead * soft(a) + run.way * soft(b) + all) % all; if (b === 1) { time = def().moment.at % all; arrived(); }   // exactly, or rounding shows the minute before
}
$('sound').addEventListener('click', async () => {
  const on = !player.on; $('sound').setAttribute('aria-pressed', on);
  if (on && !playing) { playing = true; drawPlay(); }                 // the tune follows the motion, so the motion has to run
  try { await player.toggle(on); } catch (e) { console.error(e); $('sound').setAttribute('aria-pressed', false); }
});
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
  $('shop').innerHTML = model.shopping.map((b, i) => `<li><strong>${esc(b.name)}</strong><span>${esc(b.detail)}</span>${b.tr ? `<span class="copying"><button type="button" class="copy" command="--copy" commandfor="tr-${i}"><span class="sr">Copy </span><span id="tr-${i}" lang="tr">${esc(b.tr)}</span></button><span class="tip" role="status"></span></span>` : ''}</li>`).join('');
  $('steps').innerHTML = model.steps.map(s => `<li>${esc(s)}</li>`).join('');
  const all = plates.map(plateName), names = [...new Set(all)].map(n => { const k = all.filter(m => m === n).length; return n.toLowerCase() + (k > 1 ? ` (${k} beds)` : ''); });
  $('plates').textContent = plates.length === 1 ? 'Everything fits on one 220 × 220 mm bed.' : `${plates.length} beds of 220 × 220 mm, one color each: ${names.join('; ')}. No filament swaps.`;
  $('save3mf').textContent = plates.length === 1 ? 'Print file (3MF)' : `Print files (${plates.length} × 3MF)`;
  showOrder();
}
function showOrder() { if (model && shown === state.id) { order = orderOf(def(), model, state.params[state.id], state.colors[state.id], state.print); $('message').textContent = order.message; } }
const plateName = q => q.material ? `${q.material} parts` : def().colors['abc'.indexOf(q.color)][0];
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
$('parts').addEventListener('click', async e => {
  const s = e.target.closest('[data-stl]'), k = e.target.closest('[data-pick]');
  if (s) { if (!await settled()) return; const p = model.parts.find(q => q.id === s.dataset.stl); if (p) give(partFile(p), stl([{ mesh: p.bed }])); }
  else if (k) pick(k.dataset.pick === picked ? null : k.dataset.pick);
});
$('save3mf').addEventListener('click', async () => {
  if (!await settled()) return;
  const parts = model.parts.map(p => ({ name: p.name, mesh: p.bed })), files = plates.map(q => threeMF(parts, q.items));
  if (files.length === 1) give(`${state.id}.3mf`, files[0]);
  else give(`${state.id}-beds.zip`, zip(Object.fromEntries(files.map((f, i) => [`${state.id}-bed-${i + 1}-${plateName(plates[i]).toLowerCase().replace(/[^a-z]+/g, '-')}.3mf`, f]))));
});
$('saveorder').addEventListener('click', async e => {
  const button = e.target; if (button.ariaBusy === 'true') return;
  button.ariaBusy = 'true';
  if (!await settled()) { button.ariaBusy = 'false'; return; }
  $('note').textContent = 'Drawing the form…'; await new Promise(r => setTimeout(r, 30));
  const camera = createCamera(model, state.colors[state.id]);
  try { await give(`${order.name}.zip`, await packOrder(order, model, plates, camera)); }
  catch (x) { console.error(x); $('note').textContent = 'The package could not be made. The STL buttons below still work.'; }
  camera.close(); button.ariaBusy = 'false';
});

// ---- Copying ------------------------------------------------------------------
const timers = new WeakMap(); let lastSaid = '';
function report(button, ok) {
  const tip = button.nextElementSibling; let text = ok ? 'Copied' : 'Copy failed';
  if (text === lastSaid) text += '\u00A0';                             // VoiceOver skips a message equal to the last one
  lastSaid = text; clearTimeout(timers.get(button));
  button.toggleAttribute('data-copied', ok); button.toggleAttribute('data-failed', !ok); tip.textContent = '';
  requestAnimationFrame(() => { tip.textContent = text; });
  timers.set(button, setTimeout(() => { button.removeAttribute('data-copied'); button.removeAttribute('data-failed'); setTimeout(() => { if (!button.matches('[data-copied], [data-failed]')) tip.textContent = ''; }, 200); }, 2000));
}
function oldCopy(text) {                                               // embedded pages may not be allowed to use the clipboard API
  const before = document.activeElement, field = Object.assign(document.createElement('textarea'), { value: text, readOnly: true });
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0'; document.body.append(field); field.select();
  try { return document.execCommand('copy'); } finally { field.remove(); before?.focus({ preventScroll: true }); }
}
async function copy(button, target) {
  const text = target.textContent.trim(); if (!text) return;
  try { await navigator.clipboard.writeText(text); report(button, true); } catch { report(button, oldCopy(text)); }
}
if ('CommandEvent' in window) document.addEventListener('command', e => { if (e.command === '--copy') copy(e.source, e.target); }, true);
else document.addEventListener('click', e => { const b = e.target.closest('button[command="--copy"]'), t = b && document.getElementById(b.getAttribute('commandfor')); if (t) copy(b, t); });

// ---- Colours follow the page theme --------------------------------------------
function paint() {
  const own = (MODELS.find(m => m.id === shown) || def()).stage; if (own) document.documentElement.style.setProperty('--stage', `light-dark(${own[0]}, ${own[1]})`); else document.documentElement.style.removeProperty('--stage');   // a clock in the color of the page gets its own wall
  const probe = $('probe'), get = v => { probe.style.color = `var(${v})`; return getComputedStyle(probe).color; };
  scene.colours({ stage: get('--stage'), road: get('--road'), dash: get('--dash') });
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paint);
new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

// ---- Go -------------------------------------------------------------------------
// A clock does not repeat itself: its hands run to the real time by the shorter way and then stay with it
function follow({ sync, duration }, dt) {
  const goal = sync(), gap = (goal - time + duration * 1.5) % duration - duration / 2;
  return Math.abs(gap) < 0.4 || calm.matches ? goal : (time + gap * (1 - Math.exp(-dt * 2)) + duration) % duration;
}
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.2, (now - last) / 1000); last = now;
  if (model) {
    if (run) towards(dt);
    else if (playing && state.view !== 'bed') time = model.motion.sync ? follow(model.motion, dt) : (time + dt * (document.hidden ? 0 : 1)) % model.motion.duration;
    const el = $('time'); if (Math.abs(el.value - time) > 0.02) { el.value = time; }
    fill(el);
    const label = model.motion.label(time); if ($('phase').textContent !== label) { $('phase').textContent = label; el.setAttribute('aria-valuetext', label); }
    scene.tick(time, dt);
    player.tick(time, playing && state.view !== 'bed' && !document.hidden);
  }
  requestAnimationFrame(loop);
}
drawTabs(); drawParams(); drawPrint(); drawPlay(); paint(); scene.resize();
again = 'open';
initKit({ wasmBinary }).then(rebuild).then(() => { requestAnimationFrame(loop); document.body.dataset.ready = '1'; })
  .catch(e => { console.error(e); again = null; $('busy').textContent = ''; $('error').hidden = false; $('error').textContent = 'This browser could not start the 3D engine. Try a recent version of Chrome, Firefox or Safari.'; });
window.motionLab = { state, player, get model() { return model; }, get order() { return order; }, seek: t => { run = null; playing = false; drawPlay(); time = t; } };
