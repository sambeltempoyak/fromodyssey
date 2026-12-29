// Hafalan yang tumbuh (1.45): Bot belajar dari obrolan Berta dengan AI yang tersimpan di Ingatan (tab Obrolan dan Kenangan). Tanpa AI, tanpa internet.
// Bot tidak mengarang: ia mengingat pertanyaan yang mirip lalu mengulang jawaban yang dulu, atau menyebut kenangan yang topiknya sama. Tidak cukup mirip = tidak dijawab dari sini.
// Yang rahasia dan yang sudah dilupakan tidak pernah sampai ke sini (disaring server, igHafalan_ di apps-script/Ingatan.gs).
// Modul ini murni: tidak menyimpan dan tidak mengirim apa pun (penyimpanannya di js/ingatan.js). Diuji tests/hafalan.test.mjs.

const BUANG = new Set(('yang dan di ke dari ini itu aku kamu kalian kami kita dia mereka kak dek kakak dedek ngunguk cegu berta ya yg ada akan sudah udah lagi juga aja saja dong deh sih kok kan nih tuh banget bgt mau bisa ' +
  'jadi buat untuk sama dengan karena kalau kalo tapi terus trus atau apa siapa kapan gimana bagaimana kenapa mengapa mana menurut tentang soal pada dalam para the a an and or of to in on is are was it i you me my your we hehe wkwk haha oh eh hmm halo hai').split(' '));
const TIDAK = /\b(tidak|tak|nggak|gak|ga|enggak|engga|bukan|belum|jangan|tanpa|not|no)\b/;
/** Jawaban yang hanya benar pada hari itu tidak diulang. */
const BASI = /\b(besok|kemarin|lusa|tadi|barusan|sekarang|(hari|malam|pagi|siang|sore|minggu|bulan|tahun) (ini|depan|lalu)|deadline|tenggat|jam \d+|\d{1,2} (jan|feb|mar|apr|mei|jun|jul|agu|sep|okt|nov|des)\w*)\b/;
const datar = t => String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Kata isi sebuah kalimat, tanpa kata sambung dan akhiran ringan. */
export function kataIsi(t) {
  return [...new Set(datar(t).split(' ').filter(w => w.length > 2 && !BUANG.has(w) && !TIDAK.test(w)).map(w => w.length > 5 ? w.replace(/(nya|lah|kah|pun|ku|mu)$/, '') : w))];
}
const serupa = (a, b) => a === b || (a.length > 5 && b.length > 5 && a.slice(0, 6) === b.slice(0, 6));

/** Data dari server → bahan siap cari. d = { pasangan: [{ at, q, b: [{ s, x }] }], kenangan: [{ j, r, m }] } */
export function susunHafalan(d) {
  const pasangan = [], lihat = new Set();
  for (const p of (d && d.pasangan) || []) {
    const k = kataIsi(p && p.q), kunci = k.slice().sort().join(' '), b = ((p && p.b) || []).filter(x => (x.s === 'ngunguk' || x.s === 'cegu') && String(x.x || '').trim());
    if (k.length < 2 || !b.length || lihat.has(kunci) || BASI.test(datar(p.q)) || b.some(x => BASI.test(datar(x.x)))) continue;      // terbaru lebih dulu: yang lama kalah
    lihat.add(kunci); pasangan.push({ at: p.at || 0, k, tidak: TIDAK.test(datar(p.q)), b });
  }
  const kenangan = ((d && d.kenangan) || []).filter(n => n && n.r).map(n => ({ ...n, k: kataIsi(`${n.j} ${n.r}`), judul: kataIsi(n.j) }));
  const df = new Map(), hitung = a => { for (const w of a) df.set(w, (df.get(w) || 0) + 1); }; pasangan.forEach(p => hitung(p.k)); kenangan.forEach(n => hitung(n.k));
  const N = pasangan.length + kenangan.length; return { pasangan, kenangan, bobot: w => Math.log(1 + (N + 1) / ((df.get(w) || 0) + .5)) };
}
/** Pertanyaan yang paling mirip: { nilai 0..1, p } atau null. Kata yang jarang lebih menentukan; kata yang tidak dikenal menurunkan nilainya. */
export function cariMirip(h, teks) {
  const q = kataIsi(teks); if (!h || q.length < 2) return null; const tidak = TIDAK.test(datar(teks)); let baik = null;
  for (const p of h.pasangan) {
    if (p.tidak !== tidak) continue; let sama = 0, semua = 0, kena = 0;
    for (const w of q) { const s = p.k.some(x => serupa(x, w)), b = h.bobot(w); semua += b; if (s) { sama += b; kena++; } }
    for (const w of p.k) if (!q.some(x => serupa(x, w))) semua += h.bobot(w);
    const nilai = sama / semua; if (kena >= 2 && (!baik || nilai > baik.nilai)) baik = { nilai, p };
  }
  return baik;
}
/** Kenangan yang topiknya disebut: dua kata yang sama, atau satu kata panjang yang ada di judulnya. */
export function cariKenangan(h, teks) {
  const q = kataIsi(teks); if (!h || !q.length) return null; let baik = null;
  for (const n of h.kenangan) {
    const kena = q.filter(w => n.k.some(x => serupa(x, w))), judul = kena.some(w => w.length > 4 && n.judul.some(x => serupa(x, w))); if (kena.length < 2 && !judul) continue;
    const nilai = kena.reduce((a, w) => a + h.bobot(w), 0) + (judul ? 1 : 0); if (!baik || nilai > baik.nilai) baik = { nilai, n };
  }
  return baik && baik.n;
}
