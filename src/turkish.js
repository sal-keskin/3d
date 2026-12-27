// Turkish names and notes for the order form that goes to a print shop
const GEAR = { walls: 4 }, FINE = { layer: 0.12 };

// part id -> Turkish name, or [name, settings that differ from the general ones]
export const TURKISH = {
  buggy: {
    title: 'Oyuncak buggy araba',
    parts: {
      body: 'Gövde', 'panel-right': 'Yan panel, sağ', 'panel-left': 'Yan panel, sol', rearrim: 'Arka jant (dar delikli)', frontrim: 'Ön jant (geniş delikli)', shock: 'Amortisör', lamp: 'Far',
      axlegear: ['Aks dişlisi, 36 diş', GEAR], midgear: ['Ara dişli, 36 ve 12 diş', GEAR], hub: ['Volan göbeği, 12 diş', GEAR], collar: 'Volan bileziği', spool: ['Lastik makarası', GEAR],
      chassis: 'Şasi', reararm: 'Arka salıncak', frontarm: 'Ön salıncak', reartire: 'Arka lastik', fronttire: 'Ön lastik', engine: 'Süs motoru', bumper: 'Ön tampon', tail: 'Arka panel', turret: 'Tavan kulesi', gun: 'Oyuncak top',
      windscreen: 'Ön cam plakası', sidewindow: 'Yan cam plakası', corner: 'Köşe cam plakası', louvre: 'Arka panjur plakası', hood: 'Kaput plakası', slash: 'Yan süs şeridi', nut: 'Teker somunu', peg: 'Geçme pim',
    },
    checks: p => ['Dişlilerin dişleri temiz olsun, aralarında ip veya çapak kalmasın.', 'Geçme pim, gövde deliğine elle ve sıkıca oturmalı.', `Mil deliklerini delmeyin, genişletmeyin. ${tr(p.rod)} mm çelik mili ben takacağım.`],
  },
  carousel: {
    title: 'Arabalı atlıkarınca',
    parts: {
      roof: 'Çatı', base: ['Dalgalı raylı taban', FINE], pinion: ['Direksiyonlu dişli', GEAR], sleeve: 'Orta sütun kılıfı', platform: 'Dişli döner platform', star: 'Çatı yıldızı (katlanır)', roofring: 'Damalı çatı halkası', pole: ['Araba direği', FINE], flag: 'Bayrak',
      'beetle-red': 'Mini vosvos', 'beetle-light': 'Mini vosvos', 'pickup-red': 'Mini kamyonet', 'pickup-light': 'Mini kamyonet', 'racer-red': 'Mini yarış arabası', 'racer-light': 'Mini yarış arabası',
    },
    first: 'Önce bir araba direğiyle platformu basın. Direk, platformdaki yarıktan kendi ağırlığıyla kaymıyorsa diğer parçalara geçmeden bana yazın.',
    checks: () => ['Bütün araba direkleri platformdaki yarıklardan kendi ağırlığıyla kaymalı.', 'Platform tabandaki orta milde, dişli de kendi milinde serbestçe dönmeli.', 'Dişlerin arasında ve dalgalı rayın üstünde ip veya çapak kalmasın.', 'Çatı yıldızının ince kat yerlerini bükmeyin, montajda ben katlayacağım.'],
  },
  music: {
    title: 'Müzik kutulu atlıkarınca',
    parts: {
      base: 'Taban (müzik kutusu yuvası)', deck: ['Dalgalı raylı kapak', FINE], spindle: 'Orta sütun (ip makaralı)', roof: 'Çatı', 'horse-dark': ['Direkli at', FINE], 'horse-light': ['Direkli at', FINE],
      lace: 'Dantelli pencere halkası', platform: 'Döner platform', roofring: 'Çatı süs halkası', sign: 'Yazılı tabela', star: 'Çatı yıldızı (katlanır)',
    },
    first: 'Önce bir atla platformu basın. At, platformdaki yarıktan kendi ağırlığıyla kaymıyorsa diğer parçalara geçmeden bana yazın.',
    checks: () => ['Bütün atlar platformdaki yarıklardan kendi ağırlığıyla kaymalı. En önemli kontrol bu.', 'Orta sütun, kapağın ortasındaki mile geçince hafif bir itmeyle dönmeli.', 'Kapaktaki dalgalı rayın üstü ve atların ayak altı pürüzsüz olsun, çapak kalmasın.', 'Çatı yıldızının ince kat yerlerini bükmeyin, montajda ben katlayacağım.'],
  },
  fittest: {
    title: 'Geçme test çubuğu',
    parts: { fitbar: 'Geçme test çubuğu' },
    checks: () => ['Deliklerin ölçüleri bilerek farklı. Delmeyin, genişletmeyin.'],
  },
};

export const tr = n => String(+n).replace('.', ',');                    // decimal comma
export const plain = s => s.toLocaleLowerCase('tr').replace(/[çğıöşüâ]/g, c => 'cgiosua'['çğıöşüâ'.indexOf(c)]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');   // safe in any file name

// Everyday filament colour names, matched by how close the colours look
const COLOURS = { siyah: '#1a1a1c', antrasit: '#3a3d42', gri: '#8b8f94', 'açık gri': '#c9ccce', beyaz: '#fdfdfb', krem: '#f3e8d0', bej: '#d9c3a0', kırmızı: '#d02a1e', 'koyu kırmızı': '#a92a40', bordo: '#6d1526', pembe: '#f39abb', fuşya: '#d6277f', turuncu: '#f07a1a', sarı: '#f7cc1b', 'fıstık yeşili': '#9ccc3c', yeşil: '#2b9a4a', 'koyu yeşil': '#17492c', turkuaz: '#1fb5b0', 'açık mavi': '#8cc6ec', mavi: '#2463c8', lacivert: '#1b2858', mor: '#6b3aa0', lila: '#bda4de', kahverengi: '#68402a' };
const lab = hex => {
  const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; });
  const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
export function colourName(hex) {
  const c = lab(hex); let best = null, d = Infinity;
  for (const [name, h] of Object.entries(COLOURS)) { const e = Math.hypot(...lab(h).map((v, i) => v - c[i])); if (e < d) [best, d] = [name, e]; }
  return best;
}
