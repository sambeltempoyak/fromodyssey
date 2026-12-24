// Gambar kecil yang buram untuk ruang Koleksi: tampil selama kanvasnya dimuat, dan jadi latar kalau perangkatnya tanpa WebGL (sejak 1.37).
//
//     python3 -m http.server 8123 &            dari akar repo
//     node scripts/dunia/kabut.cjs             menulis ulang bagian "kabut" di css/koleksi.css
//
// Ruangannya sendiri, tanpa tanaman dan ikannya, yang dipotret lalu dikecilkan sampai beberapa puluh piksel, jadi jalankan lagi kalau gambar rumah kaca atau akuariumnya berubah banyak.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const CSS = path.join(__dirname, '..', '..', 'css', 'koleksi.css'), AWAL = '/* kabut: dibuat scripts/dunia/kabut.cjs */\n', AKHIR = '/* akhir kabut */\n';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), H = {};
  await Promise.all([['lebar', 1280, 760, 64, 38], ['hp', 390, 800, 36, 74]].map(async ([n, w, h, a, c]) => {
    const x = await b.newContext({ viewport: { width: w, height: h }, isMobile: n === 'hp', hasTouch: n === 'hp' }), p = await x.newPage(); await p.goto((process.argv[2] || 'http://localhost:8123') + '/index.html#/settings');
    await p.evaluate(async () => { const { S } = await import('/js/util.js'); for (let i = 0; i < 14; i++) S().lessons['kabut' + i] = { done: true }; location.hash = '#/koleksi'; }); await p.waitForSelector('.koleksi.hidup', { timeout: 20000 }); await p.waitForTimeout(6000);
    for (const tema of ['light', 'dark']) {
      await p.evaluate(t => { document.documentElement.dataset.theme = t; }, tema); await p.waitForTimeout(1200);
      H[n + tema] = await p.evaluate(([a, c]) => { let s = document.querySelector('.kl-kanvas'); s.segar(true); for (let f = 8; f >= 1; f /= 2) { const o = document.createElement('canvas'); o.width = a * f; o.height = c * f; const g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; if (f === 1) g.filter = 'blur(1.3px)'; g.drawImage(s, 0, 0, o.width, o.height); if (f === 1) { g.globalCompositeOperation = 'destination-over'; g.filter = 'none'; g.drawImage(s, 0, 0, o.width, o.height); } s = o; } return s.toDataURL('image/webp', .8); }, [a, c]);
    }
  }));
  await b.close(); const latar = d => `{background:#3C6B5A url(${d}) 0 0/100% 100%}\n`;
  const isi = AWAL + '.koleksi' + latar(H.lebarlight) + 'html[data-theme=dark] .koleksi' + latar(H.lebardark).replace('#3C6B5A', '#12303A') + '@media (max-width:820px){\n.koleksi' + latar(H.hplight) + 'html[data-theme=dark] .koleksi' + latar(H.hpdark).replace('#3C6B5A', '#12303A') + '}\n' + AKHIR;
  const s = fs.readFileSync(CSS, 'utf8'), i = s.indexOf(AWAL), j = s.indexOf(AKHIR); if (i < 0 || j < i) throw new Error('tanda kabut tidak ada di css/koleksi.css');
  fs.writeFileSync(CSS, s.slice(0, i) + isi + s.slice(j + AKHIR.length)); console.log('kabut:', Object.entries(H).map(([k, v]) => k + ' ' + v.length).join(' · '));
})().catch(e => { console.error(e.message); process.exit(1); });
