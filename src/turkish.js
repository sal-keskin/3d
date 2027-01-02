// Turkish names and notes for the order form that goes to a print shop
const GEAR = { walls: 4 }, FINE = { layer: 0.12 };

// part id -> Turkish name, or [name, settings that differ from the general ones]
export const TURKISH = {
  buggy: {
    title: 'Oyuncak buggy araba',
    parts: {
      body: 'Gövde', chassis: 'Şasi', core: 'Kabin (motorlu ve kaputlu)', reararm: ['Arka salıncak', GEAR], frontarm: ['Ön salıncak', GEAR], reartire: 'Arka lastik', fronttire: 'Ön lastik',
      bumper: 'Ön tampon', tail: 'Arka panel', gun: 'Oyuncak top', rearrim: 'Arka jant', frontrim: 'Ön jant',
      axlegear: ['Aks dişlisi, 36 diş', GEAR], midgear: ['Ara dişli, 36 ve 12 diş', GEAR], hub: ['Volan göbeği, 12 diş', GEAR], spool: ['Lastik makarası', GEAR],
    },
    checks: p => ['Dişlilerin dişleri temiz olsun, aralarında ip veya çapak kalmasın.', 'Ön tampon ile arka panel, gövde ve şasinin uçlarındaki dillere elle ve sıkıca geçmeli.', 'Kabin, gövdenin altından sürtmeden girmeli.', `Mil deliklerini delmeyin, genişletmeyin. ${tr(p.rod)} mm çelik mili ben takacağım.`],
  },
  carousel: {
    title: 'Arabalı atlıkarınca',
    parts: {
      roof: 'Çatı', base: ['Dalgalı raylı taban', FINE], pinion: ['Direksiyonlu dişli', GEAR], sleeve: 'Orta sütun kılıfı', platform: 'Dişli döner platform', star: 'Çatı yıldızı (katlanır)', roofring: 'Damalı çatı halkası', pole: ['Araba direği', FINE], flag: 'Bayrak',
      'beetle-red': 'Mini vosvos', 'beetle-yellow': 'Mini vosvos', 'pickup-red': 'Mini kamyonet', 'pickup-yellow': 'Mini kamyonet', 'racer-red': 'Mini yarış arabası', 'racer-yellow': 'Mini yarış arabası',
    },
    first: 'Önce bir araba direğiyle platformu basın. Direk, platformdaki yarıktan kendi ağırlığıyla kaymıyorsa diğer parçalara geçmeden bana yazın.',
    checks: () => ['Bütün araba direkleri platformdaki yarıklardan kendi ağırlığıyla kaymalı.', 'Platform tabandaki orta milde, dişli de kendi milinde serbestçe dönmeli.', 'Dişlerin arasında ve dalgalı rayın üstünde ip veya çapak kalmasın.', 'Çatı yıldızının ince kat yerlerini bükmeyin, montajda ben katlayacağım.'],
  },
  music: {
    title: 'Müzik kutulu atlıkarınca',
    parts: {
      base: 'Taban (müzik kutusu yuvası)', deck: ['Dalgalı raylı kapak', FINE], spindle: 'Orta sütun (ip makaralı ve kalpli)', roof: 'Çatı', 'horse-gold': ['Direkli at', FINE], 'horse-light': ['Direkli at', FINE],
      lace: 'Dantelli pencere halkası', platform: 'Döner platform', roofring: 'Çatı süs halkası', star: 'Çatı yıldızı (katlanır)',
    },
    first: 'Önce bir atla platformu basın. At, platformdaki yarıktan kendi ağırlığıyla kaymıyorsa diğer parçalara geçmeden bana yazın.',
    checks: () => ['Bütün atlar platformdaki yarıklardan kendi ağırlığıyla kaymalı. En önemli kontrol bu.', 'Orta sütun, kapağın ortasındaki mile geçince hafif bir itmeyle dönmeli.', 'Kapaktaki dalgalı rayın üstü ve atların ayak altı pürüzsüz olsun, çapak kalmasın.', 'Çatı yıldızının ince kat yerlerini bükmeyin, montajda ben katlayacağım.'],
  },
  pencil: {
    title: 'Kalemlik',
    parts: { housing: 'Gövde', dial: 'Vidalı çevirme düğmesi', lift: 'Kalem asansörü', base: 'Alt kapak', pin: ['Parmak pimi', FINE] },
    notes: ['Gövdenin ve düğmenin görünen yüzü tablaya bakıyor. Temiz ve dokulu (textured) PEI tabla kullanın.', 'Stokta varsa mat PLA kullanın. İpek (silk) ve parlak filament istemiyorum.'],
    checks: () => ['Kalem asansörü, düğmenin vidasında elle rahatça ilerlemeli.', 'Kalem deliklerinde ve düğmenin çevresindeki küçük deliklerde ip veya çapak kalmasın.', 'Alt kapaktaki yarıklı pimi kırmayın. Montajda vidanın içine ben geçireceğim.'],
  },
  clock: {
    title: 'Masa saati',
    parts: { body: 'Saat gövdesi', marks: 'Kadran plakası (60 işaretli)', back: 'Sürgülü arka kapak', holder: 'Mekanizma taşıyıcısı (gövdenin içine girer)', dock: 'Saat ve termometre standı', side: 'Stant yan parçası', top: 'Stant üst rafı', low: 'Stant alt rafı (termometre yuvalı)', hour: ['Akrep', FINE], minute: ['Yelkovan', FINE], hour1: ['Yedek akrep, dar delikli', FINE], hour2: ['Yedek akrep, geniş delikli', FINE], minute1: ['Yedek yelkovan, dar delikli', FINE], minute2: ['Yedek yelkovan, geniş delikli', FINE], second: ['Saniye ibresi', FINE] },
    notes: ['Saat gövdesi, kadran yüzü tablaya bakacak şekilde basılıyor. En çok o yüz görünecek, bu yüzden temiz ve dokulu (textured) PEI tabla kullanın.', 'Stokta varsa mat PLA kullanın. İpek (silk) ve parlak filament istemiyorum.', 'Akrep ve yelkovanların hepsini aynı anda basın, küçük parçalar arada soğusun.'],
    checks: p => ['Kadran plakasındaki 60 işaret, elle bastırınca saat gövdesinin yarıklarına oturmalı.', 'Yarıkların içinde iplik veya çapak kalmasın.', 'Arka kapak, saat gövdesinin yan kanallarında elle kaymalı.', ...(p.dock === 'step' ? ['Stant raflarının uçlarındaki diller, iki yan parçanın yarıklarına elle geçmeli.'] : []), 'Akrep ve yelkovanların delik ölçüleri bilerek farklı. Delmeyin, genişletmeyin.'],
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
const COLOURS = { siyah: '#1a1a1c', antrasit: '#3a3d42', gri: '#8b8f94', 'açık gri': '#c9ccce', beyaz: '#fdfdfb', krem: '#f3e8d0', bej: '#d9c3a0', altın: '#d3a044', bronz: '#94683a', 'gümüş gri': '#b4b9bf', 'gül kurusu': '#c98a94', petrol: '#1f4e5f', 'su yeşili': '#8fb8a8', haki: '#6f6b45', kırmızı: '#d02a1e', 'koyu kırmızı': '#a92a40', bordo: '#6d1526', pembe: '#f39abb', fuşya: '#d6277f', turuncu: '#f07a1a', sarı: '#f7cc1b', 'fıstık yeşili': '#9ccc3c', yeşil: '#2b9a4a', 'koyu yeşil': '#17492c', turkuaz: '#1fb5b0', 'açık mavi': '#8cc6ec', mavi: '#2463c8', lacivert: '#1b2858', mor: '#6b3aa0', lila: '#bda4de', kahverengi: '#68402a', mercan: '#ee7460', hardal: '#dca31f' };
const SHADES = [...Object.entries(COLOURS), ['krem', '#f9f0e0'], ['lacivert', '#2b3a55'], ['somon', '#e9b7a4'], ['kırık beyaz', '#f3efe3'], ['turuncu', '#ee5a1e'], ['turuncu', '#e2703a'], ['açık mavi', '#a9c6d6'], ['petrol', '#2a8480'], ['yeşil', '#3f9b7d'], ['sarı', '#f4b71e'], ['koyu kahverengi', '#3b2a25'], ['koyu yeşil', '#2f6656'], ['koyu mor', '#47386d'], ['gri', '#a6a8a5'], ['mint yeşili', '#57cdb8'], ['mercan', '#ff5b4d'], ['bej', '#dcd2bd'], ['kiremit rengi', '#b4644c'], ['kiremit rengi', '#a85418'], ['koyu kahverengi', '#4e2a12'], ['açık pembe', '#f4c3c6'], ['açık gri', '#dfe2e1'], ['açık gri', '#b7babb'], ['kırık beyaz', '#e2ded3'], ['koyu turkuaz', '#14808a'], ['koyu mor', '#3b2f4a'], ['lacivert', '#111c36']];
const lab = hex => {
  const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; });
  const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
export function colourName(hex) {
  const c = lab(hex); let best = null, d = Infinity;
  for (const [name, h] of SHADES) { const e = Math.hypot(...lab(h).map((v, i) => v - c[i])); if (e < d) [best, d] = [name, e]; }
  return best;
}
