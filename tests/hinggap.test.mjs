// node tests/hinggap.test.mjs: tempat Ngunguk & Cegu berdiri di pulau (js/hinggap.js)
import assert from 'node:assert/strict';
import { diBelakangBatu, letakBatu, batu, hinggap, hinggapKini, LEBAR, ADIK, KAKI, TINGGI, PADAT } from '../js/hinggap.js';
import { JEJAK, RASIO, POS } from '../js/dunia-data.js';
import { titik } from '../js/pulau.js';

let diuji = 0, terburuk = 0;
for (const [nama, J] of Object.entries(JEJAK)) for (let n = 1; n <= 12; n++) {
  const B = letakBatu(J, n), S = batu(n) / 100;
  // batu di sini harus sama dengan yang digambar js/pulau.js
  for (let k = 0; k < n; k++) assert.deepEqual(B[k], titik(J, n === 1 ? .5 : (k + .5) / n), `${nama} ${n}/${k}: letak batu`);
  for (let k = 0; k < n; k++) {
    const t = diBelakangBatu(J, n, k), di = `${nama}, batu ${k + 1} dari ${n}`; diuji++;
    const w = { ngunguk: LEBAR.pulau * ADIK, cegu: LEBAR.pulau };
    assert.ok(t.ngunguk[0] < t.cegu[0], `${di}: Ngunguk di kiri Cegu`);
    for (const s of ['ngunguk', 'cegu']) {
      const [x, y] = t[s], rad = w[s] * PADAT, bawah = y * RASIO - KAKI * w[s], atas = y * RASIO - TINGGI * w[s];      // dalam lebar pulau
      assert.ok(x - rad >= .1 && x + rad <= .9, `${di}: ${s} di atas rumput (${x.toFixed(3)})`);
      assert.ok(atas / RASIO > .2 && y < .86, `${di}: ${s} di dalam gambar (${(atas / RASIO).toFixed(3)}..${y.toFixed(3)})`);
      // tidak ada batu yang tertutup badannya: tiap batu yang ada di bawah badannya harus seluruhnya di bawah telapak kakinya
      for (const [sx, sy] of B) {
        const samping = Math.max(0, Math.min(x + rad, sx + .46 * S) - Math.max(x - rad, sx - .46 * S)), tutup = Math.max(0, bawah - (sy * RASIO - .28 * S));
        if (samping > 0) { terburuk = Math.max(terburuk, tutup); assert.ok(tutup <= 1e-9, `${di}: ${s} menutupi batu (${tutup.toFixed(4)})`); }
      }
    }
    // celah di antara keduanya ada di sekitar batunya, kecuali kalau mereka digeser dari tepi pulau
    const tengah = (t.ngunguk[0] + w.ngunguk * PADAT + t.cegu[0] - w.cegu * PADAT) / 2; assert.ok(Math.abs(tengah - B[k][0]) < .2, `${di}: berdiri dekat batunya (${(tengah - B[k][0]).toFixed(3)})`);
  }
}
// pos di Kemah: mereka berdiri di rumput depan, di bawah semua pos yang bisa diketuk
const KEMAH = { ngunguk: [.46, .795], cegu: [.275, .755] }, RK = 1548 / 1800;
for (const s of ['ngunguk', 'cegu']) {
  const w = LEBAR.kemah * (s === 'ngunguk' ? ADIK : 1), [x, y] = KEMAH[s], kiri = x - w * PADAT, kanan = x + w * PADAT, atas = y - TINGGI * w / RK * .78;      // badan yang padat mulai kira-kira 78% tinggi kanvasnya
  for (const [n, p] of Object.entries(POS)) {
    if (n === 'unggun') continue; const [l, t, lb, tg] = p.kotak, tumpang = Math.max(0, Math.min(kanan, l + lb) - Math.max(kiri, l)) * Math.max(0, (t + tg) - atas);
    assert.ok(tumpang / (lb * tg) < .06, `Kemah: ${s} menutupi pos ${n} (${(tumpang / (lb * tg) * 100).toFixed(1)}%)`);
  }
}
// pengumuman: yang terakhir selalu bisa ditanyakan, juga tanpa layar
hinggap({ ngunguk: { x: 1, y: 2 }, cegu: { x: 3, y: 4 }, lebar: 100, kunci: 'uji' }); assert.equal(hinggapKini().kunci, 'uji'); hinggap(null); assert.equal(hinggapKini(), null);
console.log(`hinggap: ok (${diuji} tempat berdiri, tidak ada batu yang tertutup)`);
