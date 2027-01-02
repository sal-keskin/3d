// Everything a print shop needs to know, in Turkish: a message, a printable form with pictures, and numbered files.
import { plasticVolume, grams } from './mass.js';
import { stl, threeMF, zip } from './export.js';
import { strToU8 } from 'fflate';
import { TURKISH, tr, plain, colourName } from './turkish.js';

const cap = s => s[0].toLocaleUpperCase('tr') + s.slice(1);

export function orderOf(def, model, params, colors, print) {
  const words = def.words || TURKISH[def.id], groups = [];
  const heavy = g => g < 10 ? tr(Math.max(0.1, g).toFixed(1)) : tr(Math.round(g));
  let no = 0, total = 0;
  for (const key of [...new Set(model.parts.map(p => `${p.color}/${p.material || ''}`))].sort()) {
    const [side, soft] = key.split('/'), hex = colors['abc'.indexOf(side)] || colors[0], colour = colourName(hex), material = soft || print.material, rows = [];
    for (const p of model.parts.filter(q => `${q.color}/${q.material || ''}` === key)) {
      const entry = [words.parts[p.id]].flat(), [name, own = {}] = entry, g = grams(plasticVolume(p.stats, print.infill / 100), material);
      if (!name) throw new Error(`No Turkish name for ${def.id}/${p.id}`);
      no++; total += g * p.qty;
      rows.push({ no, part: p, name, qty: p.qty, size: p.size.map(n => tr(n.toFixed(1))).join(' × '), g, grams: heavy(g),
        file: `${String(no).padStart(2, '0')}-${plain(name)}-${p.qty}-adet.stl`, layer: own.layer || 0.2, walls: Math.max(own.walls || 0, print.walls), brim: /brim/i.test(p.note || '') });
    }
    const sum = rows.reduce((s, r) => s + r.g * r.qty, 0);
    groups.push({ hex, colour, material, rows, folder: `${plain(colour)}-${material}`, pieces: rows.reduce((s, r) => s + r.qty, 0), grams: heavy(sum) });
  }
  const seen = {}; for (const g of groups) { seen[g.folder] = (seen[g.folder] || 0) + 1; if (seen[g.folder] > 1) g.folder += `-${seen[g.folder]}`; }   // two colours with the same name keep their own folder
  const rows = groups.flatMap(g => g.rows), thin = [...new Set(rows.map(r => r.layer))].filter(l => l < 0.2).sort((a, b) => b - a), strong = rows.filter(r => r.walls > print.walls), brim = rows.filter(r => r.brim);
  const list = q => q.map(r => r.no).join(', ').replace(/, (\d+)$/, ' ve $1') + ` numaralı ${q.length > 1 ? 'dosyalarda' : 'dosyada'}`, soft = groups.filter(g => g.material !== print.material);
  const settings = [
    ['Malzeme', print.material + (soft.length ? `, lastikler ${soft[0].material}` : '')],
    ['Dolgu oranı', `%${print.infill}`],
    ['Dolgu deseni', 'Gyroid'],
    ['Katman kalınlığı', `0,20 mm${thin.length ? ` (${thin.map(l => `${list(rows.filter(r => r.layer === l))} ${tr(l.toFixed(2)).padEnd(4, '0')} mm`).join('; ')})` : ''}`],
    ['Duvar sayısı', `${print.walls}${strong.length ? ` (${list(strong)} ${strong[0].walls})` : ''}`],
    ['Üst ve alt katman', '5'],
    ['Nozül', '0,4 mm'],
    ['Fil ayağı telafisi', '0,1-0,2 mm'],
    ['Destek', 'Yok'],
    ['Brim', brim.length ? `5 mm, yalnızca ${list(brim)}` : 'Yok'],
    ['Ölçek', '%100, birim milimetre'],
    ['Baskı yönü', 'Dosyadaki gibi, döndürmeyin'],
  ];
  const notes = [
    'Parçalar desteksiz basılacak şekilde tasarlandı. Dilimleme programı uyarı verse de destek eklemeyin.',
    'Dosya adının sonundaki sayı, o parçadan kaç adet basılacağını gösterir.',
    `Hazır tabla (3MF) dosyalarında yalnızca yerleşim var. Ayarları listeden girin${thin.length ? ', katmanı her parçada ayrı seçin' : ''}.`,
    `${brim.length ? 'Brim kalıntılarını ve baskı' : 'Baskı'} ipliklerini (stringing) temizleyin. Zımpara, boya ve yapıştırma istemiyorum, montajı ben yapacağım.`,
    ...(words.first ? ['İpek (silk) filament kullanmayın, parçalar birbirine sürtünerek çalışıyor.', words.first] : []),
    ...(words.notes || []),
    `Renk kodları yaklaşık. Aynı renk stokta yoksa en yakın tonu yazın, onaylayayım.`,
    'Parçaları renklerine göre ayrı poşetleyin. İnce parçalar kırılgan, kutuyla gönderin.',
  ];
  const checks = words.checks(params), pieces = groups.reduce((s, g) => s + g.pieces, 0), room = p => Math.max(p.size[0], p.size[1]) * 1e4 + p.size[0] * p.size[1] * p.size[2] / 1e4, biggest = model.parts.reduce((m, p) => room(p) > room(m) ? p : m).size;
  const tight = 'Parçaları denedikten sonra yine ayırın. Biri sıkı gelirse yatay ölçü telafisini (XY compensation) ayarlayıp yalnızca o parçayı yeniden basın.';
  const facts = [['Parça', `${pieces} adet (${rows.length} STL dosyası)`], ['Toplam ağırlık', `yaklaşık ${heavy(total)} g`], ['En büyük parça', `${biggest.map(n => Math.ceil(n)).join(' × ')} mm`]];
  const message = [
    'Merhaba,', '', 'Aşağıdaki 3D baskı işi için fiyat ve teslim süresi öğrenmek istiyorum. STL dosyaları, hazır tabla düzenleri (3MF) ve resimli sipariş formu ekteki ZIP dosyasında.', '',
    `İş: ${words.title}`, ...facts.map(([a, b]) => `${a}: ${b}`), ...groups.map(g => `${cap(g.colour)} ${g.material} (${g.hex}): ${g.pieces} adet, yaklaşık ${g.grams} g`), '',
    'BASKI AYARLARI', ...settings.map(([a, b]) => `${a}: ${b}`), '',
    'PARÇALAR', ...groups.flatMap(g => [`${cap(g.colour)} ${g.material}`, ...g.rows.map(r => `${r.no}. ${r.name}: ${r.qty} adet, ${r.size} mm`), '']),
    'NOTLAR', ...notes.map(n => `- ${n}`), '', 'GÖNDERMEDEN ÖNCE KONTROL', ...checks.map(n => `- ${n}`), ...(def.id === 'fittest' ? [] : [`- ${tight}`]), '', 'Teşekkürler.',
  ].join('\n');
  return { title: words.title, groups, settings, notes, checks: def.id === 'fittest' ? checks : [...checks, tight], facts, message, pieces, name: `siparis-${plain(words.title)}` };
}

// ---- The form, drawn as A4 pages ------------------------------------------------------------------------------------------------
const W = 1654, H = 2339, M = 110, INK = '#16282b', SOFT = '#4d6265', LINE = '#d3dfdd', PALE = '#e9f2f0';
const face = (size, weight = 400) => `${weight} ${size}px Rubik, "Segoe UI", system-ui, sans-serif`;

// fit = how close the lines stand. A page with only two or three parts on it is a waste, so closer lines are tried until the form has two pages
export function drawForm(order, camera) {
  const shots = new Map(), once = (key, take) => { if (!shots.has(key)) shots.set(key, take()); return shots.get(key); }, pics = { whole: (w, h) => once('whole', () => camera.whole(w, h)), part: (p, hex, w, h) => once(p, () => camera.part(p, hex, w, h)) };
  let best; for (const fit of [1, 0.95, 0.9, 0.85]) { const pages = layout(order, pics, fit); if (!best || pages.length < best.length) best = pages; if (best.length < 3) break; }
  return best;
}
function layout(order, { whole, part }, fit) {
  const pages = [], T = fit < 0.93 ? 26 : 28, LEAD = 38 * fit / T; let c, y;
  const page = () => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.textBaseline = 'alphabetic'; pages.push(cv); y = M; };
  const say = (t, x, at, size = 32, weight = 400, color = INK, align = 'left') => { c.font = face(size, weight); c.fillStyle = color; c.textAlign = align; c.fillText(t, x, at); };
  const wrap = (t, width, size, weight = 400) => { c.font = face(size, weight); const out = ['']; for (const w of t.split(' ')) { const next = out.at(-1) ? `${out.at(-1)} ${w}` : w; if (c.measureText(next).width > width && out.at(-1)) out.push(w); else out[out.length - 1] = next; } return out; };
  const para = (t, x, width, size = 32, weight = 400, color = INK, gap = 1.42) => { for (const l of wrap(t, width, size, weight)) { say(l, x, y, size, weight, color); y += size * gap; } };
  const rule = (at, color = LINE) => { c.fillStyle = color; c.fillRect(M, at, W - 2 * M, 2); };
  const box = (x, at, w, h, r, color) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, at, w, h, r); c.fill(); };
  const swatch = (x, at, r, hex) => { c.beginPath(); c.arc(x, at, r, 0, 7); c.fillStyle = hex; c.fill(); c.lineWidth = 2; c.strokeStyle = '#7c9794'; c.stroke(); };

  page();
  const picW = 640, picH = 700, left = W - 2 * M - picW - 60;
  box(W - M - picW, M, picW, picH, 28, PALE);
  c.save(); c.beginPath(); c.roundRect(W - M - picW, M, picW, picH, 28); c.clip(); c.drawImage(whole(picW, picH), W - M - picW, M, picW, picH); c.restore();
  y = M + 34; say('3D baskı sipariş formu', M, y, 34, 500, SOFT); y += 84;
  para(order.title, M, left, 72, 700, INK, 1.1); y += 4;
  for (const [a, b] of order.facts) { say(a, M, y, 28, 400, SOFT); y += 38; say(b, M, y, 34, 500); y += 42; }
  y += 6;
  for (const g of order.groups) { swatch(M + 24, y + 2, 24, g.hex); say(`${cap(g.colour)} ${g.material}`, M + 66, y - 4, 34, 700); say(`${g.pieces} adet, yaklaşık ${g.grams} g, renk kodu ${g.hex}`, M + 66, y + 32, 26, 400, SOFT); y += 76; }
  y = Math.max(y, M + picH) + 52;
  say('Baskı ayarları', M, y, 40, 700); y += 22;
  for (const [a, b] of order.settings) { rule(y); y += 34 * fit; say(a, M, y, T, 400, SOFT); const x = M + 420, start = y; para(b, x, W - M - x, T, 500); y = Math.max(y, start + 40) - 40 + 12 * fit; }
  y += 60;
  const bullets = (head, items) => {
    const tall = 52 + items.reduce((n, t) => n + wrap(t, W - 2 * M - 36, T).length * 38 * fit + 3, 0);
    if (y + tall > H - M + 20) { page(); y += 34; }
    say(head, M, y, 40, 700); y += 52; for (const t of items) { swatch(M + 8, y - 10, 5, INK); para(t, M + 36, W - 2 * M - 36, T, 400, INK, LEAD); y += 3; } y += 28;
  };
  bullets('Notlar', order.notes); bullets('Göndermeden önce kontrol edin', order.checks);

  // Parts, a picture for each. x of every column
  const ROW = Math.round(156 * fit), col = { no: M, pic: M + 62, name: M + 330, qty: M + 845, size: M + 885, extra: M + 1232 };
  const head = first => { say(first ? 'Parça listesi' : 'Parça listesi, devamı', M, y + 34, 44, 700); y += 86; };
  let named = false;                                                                  // column titles once a page
  const names = () => { if (named) return; named = true; y += 30; for (const [t, x, a] of [['No', col.no], ['Parça ve dosya adı', col.name], ['Adet', col.qty, 'right'], ['Ölçü ve ağırlık (tanesi)', col.size], ['Ayar', col.extra]]) say(t, x, y, 24, 400, SOFT, a); y += 18; };
  if (pages.length > 1 && y < H * 0.4) y += 24; else page();                           // a second page that has only begun takes the list as well
  head(true);
  order.groups.forEach((g, k) => {
    if (y + 150 + ROW > H - M) { page(); head(false); named = false; } else if (k) y += 34;
    box(M, y, W - 2 * M, 70, 16, PALE); swatch(M + 40, y + 35, 20, g.hex); say(`${cap(g.colour)} ${g.material}`, M + 78, y + 47, 34, 700); say(`Klasör: ${g.folder}`, W - M - 28, y + 46, 27, 400, SOFT, 'right'); y += 82; names();
    for (const r of g.rows) {
      if (y + ROW > H - M) { page(); head(false); named = false; y -= 30; names(); }
      rule(y);
      say(String(r.no), col.no, y + 92 * fit, 36, 700); box(col.pic, y + 8, 232, ROW - 16, 12, '#c3d3d0'); c.drawImage(part(r.part, g.hex, 232, 140), col.pic + 116 * (1 - fit), y + 8, 232 * fit, 140 * fit);
      const keep = y, nm = wrap(r.name, 440, 33, 700).slice(0, 2); y += (nm.length > 1 ? 48 : 68) * fit; for (const l of nm) { say(l, col.name, y, 33, 700); y += 40 * fit; }
      c.font = face(22); say(r.file, col.name, y + 4, Math.min(22, 22 * 440 / c.measureText(r.file).width), 400, SOFT); y = keep;
      say(String(r.qty), col.qty, y + 96 * fit, 54, 700, INK, 'right'); say(`${r.size} mm`, col.size, y + 68 * fit, 25, 500); say(`${r.grams} g`, col.size, y + 106 * fit, 25, 400, SOFT);
      const strong = r.layer < 0.2 || r.walls > order.groups.flatMap(q => q.rows).reduce((m, q) => Math.min(m, q.walls), 9);
      say(`Katman ${r.layer.toFixed(2).replace('.', ',')} mm`, col.extra, y + 50 * fit, 25, r.layer < 0.2 ? 700 : 400); say(`${r.walls} duvar`, col.extra, y + 86 * fit, 25, strong && r.layer === 0.2 ? 700 : 400); say(r.brim ? 'Brim 5 mm' : 'Brim yok', col.extra, y + 122 * fit, 25, r.brim ? 700 : 400);
      y += ROW;
    }
  });
  pages.forEach((cv, i) => { c = cv.getContext('2d'); say(`${order.title}, sayfa ${i + 1}/${pages.length}`, W - M, H - 48, 24, 400, SOFT, 'right'); });
  return pages;
}

// A PDF that holds one JPEG per A4 page
export function pdf(jpegs) {
  const chunks = [], at = []; let size = 0;
  const add = d => { const b = typeof d === 'string' ? strToU8(d, true) : d; chunks.push(b); size += b.length; };
  const obj = (n, ...body) => { at[n] = size; add(`${n} 0 obj\n`); body.forEach(add); add('\nendobj\n'); };
  add('%PDF-1.4\n');
  obj(1, '<</Type/Catalog/Pages 2 0 R>>');
  obj(2, `<</Type/Pages/Count ${jpegs.length}/Kids[${jpegs.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
  jpegs.forEach((j, i) => {
    const n = 3 + i * 3, draw = 'q 595.28 0 0 841.89 0 0 cm /P Do Q';
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</P ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`);
    obj(n + 1, `<</Length ${draw.length}>>stream\n${draw}\nendstream`);
    obj(n + 2, `<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>stream\n`, j, '\nendstream');
  });
  const start = size, n = 3 + jpegs.length * 3;
  add(`xref\n0 ${n}\n0000000000 65535 f \n${at.slice(1).map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer<</Size ${n}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`);
  const out = new Uint8Array(size); let o = 0; for (const b of chunks) { out.set(b, o); o += b.length; } return out;
}

const jpeg = cv => new Promise((ok, bad) => cv.toBlob(b => b ? b.arrayBuffer().then(a => ok(new Uint8Array(a))) : bad(new Error('picture')), 'image/jpeg', 0.88));

// The whole package: form, message, one folder of STL files per colour, and ready-made beds for shops that prefer them
export async function packOrder(order, model, plates, camera) {
  try { await Promise.all([400, 500, 700].map(w => document.fonts.load(`${w} 32px Rubik`, 'Aağüşıöçİ'))); } catch { /* the form falls back to the system font */ }
  const files = { 'siparis-formu.pdf': pdf(await Promise.all(drawForm(order, camera).map(jpeg))), 'mesaj.txt': strToU8(order.message.replace(/\n/g, '\r\n')) };
  for (const g of order.groups) for (const r of g.rows) files[`${g.folder}/${r.file}`] = stl([{ mesh: r.part.bed }]);
  const named = model.parts.map(p => ({ name: order.groups.flatMap(g => g.rows).find(r => r.part === p).name, mesh: p.bed }));
  plates.forEach((q, i) => { const g = order.groups.find(k => k.rows.some(r => r.part === model.parts[q.items[0].index])); files[`hazir-tabla-3mf/${i + 1}-${g.folder}.3mf`] = threeMF(named, q.items); });
  return zip(files);
}
