// Hari-hari yang disapa Ngunguk & Cegu selagi air terjun Mata Jitu dimuat (sejak 1.35). Hanya data dan tanggal, tanpa DOM: diuji tests/sapaan.test.mjs.
// Yang dihitung tanggal di perangkat Berta. Hanya hari yang sudah dipilih Ejak yang ditaruh di sini.
//
//   id       nama adegannya, sekaligus yang ditulis di alamat untuk mencobanya kapan saja: ?sapaan=natal
//   dari     'BB-TT' atau 'BB-TT JJ' (mulai jam itu); hari yang berpindah tiap tahun: 'TTTT-BB-TT'. sampai = hari terakhirnya (ikut dihitung penuh)
//   ucap     yang mereka ucapkan berdua, baris demi baris. Ini bawaannya saja: yang dipakai kalimat di ingatan bersama mereka (Google Sheets,
//            docs/ingatan-ngunguk-cegu.md), tab Dialog Ngunguk dan Dialog Cegu, "Kapan" = sapaan.<id>; seruan kecil mereka: sapaan.<id>.seru
//   seru     seruan kecil sebelum ucapannya, satu untuk tiap boneka
//   rona     warna gelembung ucapannya, diambil dari adegannya (mengalir pelan dari satu ke berikutnya); tinta = warna baris pertama dan baris berikutnya.
//            Tiap tinta harus terbaca di atas tiap rona (4,5:1; dijaga tests/sapaan.test.mjs)
//   adegan   memuat adegannya (js/sapaan/…); baru diunduh kalau harinya tiba
export const SAPAAN = [
  { id: 'natal', nama: 'Natal', dari: '12-24 18', sampai: '12-26', ucap: ['Selamat Natal, Bertaa!', 'Damai Kristus.'], seru: { ngunguk: 'Hihi!', cegu: 'Hm?' },
    rona: ['#A8262B', '#7E1B33', '#1D6A45', '#135A5A'], tinta: ['#FFF8E7', '#FFE08A'], adegan: () => import('./sapaan/natal.js') },
];

const dua = n => String(n).padStart(2, '0');
/** Sapaan untuk saat ini, atau null. paksa = id dari alamat (?sapaan=…), untuk mencoba di luar harinya. */
export function sapaanUntuk(kini = new Date(), paksa = '', daftar = SAPAAN) {
  if (paksa) return daftar.find(s => s.id === paksa) || null;
  const hari = `${dua(kini.getMonth() + 1)}-${dua(kini.getDate())}`, jam = dua(kini.getHours()), th = kini.getFullYear();
  return daftar.find(s => {
    const pas = s.dari.length > 8 ? `${th}-${hari}` : hari, [d, j = '00'] = s.dari.split(' '), akhir = s.sampai || d;
    return pas >= d && pas <= akhir && (pas > d || jam >= j);
  }) || null;
}

/** Kalimat sapaan dari ingatan bersama (dialog = isi `dialog` di kunci fromodyssey.ingatan, lihat js/ingatan.js), atau bawaannya kalau di sana kosong.
 *  Ucapannya diucapkan berdua: yang dipakai baris di Dialog Ngunguk; kalau di sana tidak ada, baris di Dialog Cegu. Seruannya milik masing-masing. */
export function kalimatSapaan(acara, dialog) {
  const baris = (w, k, n, pj) => { const a = dialog && dialog[w] && dialog[w][k]; return (Array.isArray(a) ? a : []).filter(x => typeof x === 'string' && x.trim()).map(x => x.trim().slice(0, pj)).slice(0, n); };
  const k = 'sapaan.' + acara.id, n = baris('ngunguk', k, 3, 80), c = baris('cegu', k, 3, 80), seru = {};
  for (const w of ['ngunguk', 'cegu']) seru[w] = baris(w, k + '.seru', 1, 24)[0] || (acara.seru || {})[w] || '';
  return { ucap: n.length ? n : c.length ? c : acara.ucap, seru };
}
