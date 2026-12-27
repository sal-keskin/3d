import { zipSync, strToU8 } from 'fflate';

// items: [{ mesh: { pos, tri }, x, y }] -> binary STL
export function stl(items) {
  const count = items.reduce((s, i) => s + i.mesh.tri.length / 3, 0);
  const buf = new ArrayBuffer(84 + count * 50), v = new DataView(buf);
  new Uint8Array(buf, 0, 80).set(strToU8('Motion Lab, millimetres'));
  v.setUint32(80, count, true);
  let o = 84;
  for (const { mesh: { pos, tri }, x = 0, y = 0 } of items) for (let i = 0; i < tri.length; i += 3) {
    const p = [0, 1, 2].map(k => { const n = tri[i + k] * 3; return [pos[n] + x, pos[n + 1] + y, pos[n + 2]]; });
    const [a, b, c] = p, u = b.map((q, k) => q - a[k]), w = c.map((q, k) => q - a[k]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1;
    for (const q of [n.map(q => q / l), a, b, c]) for (const f of q) { v.setFloat32(o, f, true); o += 4; }
    o += 2;
  }
  return new Uint8Array(buf);
}

const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = n => +n.toFixed(4);

// parts: [{ name, mesh, size }], items: [{ index, x, y, turn }] -> 3MF, every copy a separate, named object on the bed
export function threeMF(parts, items) {
  const used = [...new Set(items.map(i => i.index))];
  const objects = used.map(i => {
    const { pos, tri } = parts[i].mesh, vs = [], ts = [];
    for (let k = 0; k < pos.length; k += 3) vs.push(`<vertex x="${num(pos[k])}" y="${num(pos[k + 1])}" z="${num(pos[k + 2])}"/>`);
    for (let k = 0; k < tri.length; k += 3) ts.push(`<triangle v1="${tri[k]}" v2="${tri[k + 1]}" v3="${tri[k + 2]}"/>`);
    return `<object id="${i + 1}" type="model" name="${esc(parts[i].name)}"><mesh><vertices>${vs.join('')}</vertices><triangles>${ts.join('')}</triangles></mesh></object>`;
  });
  const build = items.map(i => `<item objectid="${i.index + 1}" transform="${i.turn ? '0 1 0 -1 0 0 0 0 1' : '1 0 0 0 1 0 0 0 1'} ${num(i.x + (i.turn ? parts[i.index].size[1] : 0))} ${num(i.y)} 0"/>`);
  return zipSync({
    '[Content_Types].xml': strToU8('<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'),
    '_rels/.rels': strToU8('<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'),
    '3D/3dmodel.model': strToU8(`<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources>${objects.join('')}</resources><build>${build.join('')}</build></model>`),
  }, { level: 6 });
}

export const zip = files => zipSync(files, { level: 6 });
