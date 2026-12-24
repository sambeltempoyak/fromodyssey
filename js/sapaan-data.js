// Hari-hari yang disapa Ngunguk & Cegu selagi air terjun Mata Jitu dimuat (sejak 1.35). Hanya data dan tanggal, tanpa DOM: diuji tests/sapaan.test.mjs.
// Yang dihitung tanggal di perangkat Berta. Hanya hari yang sudah dipilih Ejak yang ditaruh di sini.
//
//   id       nama adegannya, sekaligus yang ditulis di alamat untuk mencobanya kapan saja: ?sapaan=natal
//   dari     'BB-TT' atau 'BB-TT JJ' (mulai jam itu); hari yang berpindah tiap tahun: 'TTTT-BB-TT'. sampai = hari terakhirnya (ikut dihitung penuh)
//   ucap     yang mereka ucapkan berdua, baris demi baris
//   adegan   memuat adegannya (js/sapaan/…); baru diunduh kalau harinya tiba
export const SAPAAN = [
  { id: 'natal', nama: 'Natal', dari: '12-24 18', sampai: '12-26', ucap: ['Selamat Natal, Bertaa!', 'Damai Kristus.'], adegan: () => import('./sapaan/natal.js') },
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
