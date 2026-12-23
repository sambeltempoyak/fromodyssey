// Teman sekelas (sejak 1.19): di soal tertentu Ngunguk dan Cegu membela jawaban yang berbeda, lalu Berta memutuskan.
// Kunci = "<id pelajaran>:M<pilihan ganda ke-berapa>". Angka = indeks opsi di js/lessons.js.
// Yang benar bergantian: kadang Ngunguk, kadang Cegu, kadang dua-duanya salah. Alasannya tidak boleh membocorkan jawaban.
// Dicoba dulu di unit 3; soal tanpa entri di sini tampil seperti biasa. Diperiksa tests/debat.test.mjs.
export const DEBAT = {
  'u3l1:M1': { n: [0, 'Kan keliatan, Kak. Ngobrol di dapur berarti nggak peduli sama rapatnya.'], c: [3, 'Cegu pilih yang bisa dihitung, walau terasa kering.'] },
  'u3l2:M1': { n: [0, 'Duduk sebelah ibunya, tangan ikut kotor! Itu baru belajar.'], c: [1, 'Satu jam yang tenang, semua terekam. Bisa kita dengar lagi nanti.'] },
  'u3l2:M2': { n: [0, 'Sayang kalau bolong, Kak. Tanya aja baik-baik.'], c: [3, 'Mungkin memang tidak penting. Cegu akan maju ke bagian berikutnya.'] },
  'u3l3:M1': { n: [1, 'Aku kadang anak rumah, kadang tamu. Kok labelnya nempel satu aja?'], c: [0, 'Kalau terlalu dekat, mata kita bisa ikut kabur. Mungkin itu yang ia maksud.'] },
  'u3l3:M2': { n: [1, 'Udah lama bareng, udah dipercaya. Kayak keluarga sendiri!'], c: [2, 'Yang ini mengaku punya kepentingan. Agak berani untuk sebuah proposal.'] },
  'u3l4:M1': { n: [0, 'Kalau aku nggak mau difoto terus tetep difoto, aku ngambek seminggu.'], c: [3, 'Temenggung lebih mengenal mereka. Mungkin beliau bisa menjembatani.'] },
  'u3l5:M1': { n: [3, 'Aktivis kan di kota, bawa poster. Yang di desa itu penelitian.'], c: [2, 'Menurut Cegu soal letak duduknya: ikut di dalam, atau dari samping.'] },
  'u3l5:M2': { n: [2, 'Terbitin dulu! Biar nggak ada yang sempat nutup-nutupin.'], c: [0, 'Hubungan yang rusak susah diperbaiki. Cegu akan menunggu waktunya.'] },
};
// sesudah diperiksa: [Ngunguk, Cegu], menurut siapa yang benar dan apakah Berta benar
const SESUDAH = {
  n: { ok: [['Tuh kan, Kak! Kita satu otak!', 'Aku bener! Catat tanggalnya!'], ['Cegu yang keliru. Senang bisa belajar darimu.', 'Oyi, sekarang kelihatan. Terima kasih.']],
    no: [['Hehe, aku bener. Tapi aku juga cuma nebak dikit.', 'Aku menang! Sini, aku ceritain pelan-pelan.'], ['Cegu juga keliru. Kita ulang nanti, berdua.', 'Kita sama-sama meleset. Tidak apa-apa.']] },
  c: { ok: [['Yah, aku salah. Tapi kakak bener, jadi aku ikut seneng.', 'Oke oke, Kak Cegu menang. Kali ini.'], ['Kita melihat hal yang sama, Berta.', 'Oyi. Tepat.']],
    no: [['Aku juga salah, Kak! Tos dulu.', 'Kita salah bareng, jadi nggak malu.'], ['Cegu kebetulan pas. Nanti kita baca lagi bareng.', 'Pelan-pelan. Soalnya memang licin.']] },
  0: { ok: [['Lho! Kita dua-duanya salah?! Kakak hebat!', 'Kak, kakak ngalahin kita berdua!'], ['Kamu tidak ikut kami. Itu bagus sekali.', 'Kami berdua keliru. Terima kasih, Berta.']],
    no: [['Bertiga salah semua. Rekor!', 'Wah, kompak salahnya.'], ['Soal ini akan kembali. Kita tunggu bertiga.', 'Kita bertiga belajar yang ini.']] },
};
const pilih = a => a[Math.floor(Math.random() * a.length)];

/** steps = langkah pelajaran ASLI; idx = indeks langkah di sana. M1/M2 = pilihan ganda ke-1/ke-2 dalam pelajaran itu. */
export function cariDebat(lessonId, idx, steps) {
  if (!steps || !steps[idx] || steps[idx].t !== 'mcq') return null;
  const ke = steps.slice(0, idx + 1).filter(s => s.t === 'mcq').length, d = DEBAT[`${lessonId}:M${ke}`]; if (!d) return null;
  const a = steps[idx].a; return { n: { k: d.n[0], teks: d.n[1] }, c: { k: d.c[0], teks: d.c[1] }, benar: d.n[0] === a ? 'n' : d.c[0] === a ? 'c' : 0 };
}
export const sesudahDebat = (d, ok) => { const x = SESUDAH[d.benar][ok ? 'ok' : 'no']; return { n: pilih(x[0]), c: pilih(x[1]) }; };

/* wajah kecil mereka, dipotret sekali dari model yang sama (cadangan: emoji) */
let potretP = null;
export function potret() {
  return potretP || (potretP = Promise.all([import('../lib/ngunguk-cegu/geo.js'), import('../lib/ngunguk-cegu/characters.js'), import('../lib/ngunguk-cegu/gl.js'), import('../lib/ngunguk-cegu/rig.js')]).then(([g, ch, gl, rg]) => {
    const out = {};
    for (const who of ['ngunguk', 'cegu']) {
      const cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;left:-300px;top:0;width:96px;height:96px'; document.body.append(cv);
      const v = new gl.PlushView(cv, { maxDpr: 2 }), m = g.buildGraph(ch.CHARACTERS[who], { quality: 0.5 }); v.load(m);
      v.view.zoom = who === 'cegu' ? 1.45 : 1.6; v.view.lift = m.height * (who === 'cegu' ? 0.12 : 0.17); v.view.pitch = 0.08;
      const r = new rg.Rig(who, { reducedMotion: true, autoFidget: false }); r.update(0.016); v.draw(r.pose); out[who] = cv.toDataURL('image/png'); v.dispose(); cv.remove();
    }
    return out;
  }).catch(e => { console.warn('potret', e); return null; }));
}
