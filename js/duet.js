// Obrolan pendek Ngunguk & Cegu di beranda Rimba (js/rumah.js). Hanya data dan pemilihan, tanpa DOM.
// Satu baris: [siapa, teks, gerak]. {judul} = pelajaran terakhir yang selesai, {ulang} = jumlah soal yang menunggu diulang.
// Tidak pernah menagih, tidak pernah menyebut berapa lama Berta pergi.
const n = (t, g) => ['ngunguk', t, g], c = (t, g) => ['cegu', t, g];

export const DUET = {
  selesai: [
    [n('Kak Cegu, aku masih mikirin "{judul}".', 'peek'), c('Bagian yang mana?', 'tilt'), n('Bagian judulnya. Panjang.', 'raspberry'), c('(si atas menahan tawa)', 'whisper')],
    [n('Aku udah ngajarin "{judul}" ke pisangku!', 'bounce'), c('Pisangnya paham?', 'nod'), n('Paham. Terus kumakan.', 'wiggle')],
    [c('"{judul}" itu enaknya dipikir sambil jalan pelan.', 'nod'), n('Kakimu pendek, Kak. Semua jalanmu pelan.', 'raspberry'), c('Oyi. Makanya aku paham.', 'slowblink')],
  ],
  ulang: [
    [n('Eh, soal yang kemarin meleset itu masih duduk di pojok hutan.', 'peek'), c('Biarkan duduk. Nanti kita sapa bareng.', 'nod')],
    [c('Ada {ulang} soal yang minta ditengok lagi.', 'tilt'), n('Aku temenin! Aku juga lupa semua jawabannya.', 'wiggle')],
  ],
  pagi: [
    [n('Kabutnya tebel! Aku nggak keliatan!', 'spin'), c('Kamu kelihatan, Dek. Kamu juga kedengaran.', 'slowblink')],
    [c('Pagi. Burungnya sudah bangun duluan.', 'nod'), n('Aku juga udah! Dari tadi! Hampir.', 'bounce')],
  ],
  malam: [
    [n('Kunang-kunangnya kuhitung: satu, dua, banyak.', 'peek'), c('Hitungan yang bagus.', 'slowblink')],
    [c('Malam di hutan itu ramai, kalau kita diam.', 'whisper'), n('...', 'peek'), n('Aku nggak kuat diam. Maaf.', 'wiggle')],
  ],
  umum: [
    [n('Kalau aku dilempar tinggi, aku bisa lihat burung itu dari dekat!', 'bounce'), c('Cegu lebih suka lihat dari bawah.', 'nod')],
    [c('Gajahnya dari tadi melirik keranjang.', 'tilt'), n('Itu pisangKU.', 'raspberry')],
    [n('Kak Cegu, kalau kita dilukis, kita ini data apa temen?', 'peek'), c('Teman yang kebetulan tercatat.', 'nod')],
    [n('Ayo main lempar-lemparan!', 'bounce'), c('Siapa yang dilempar?', 'tilt'), n('Kamu.', 'wiggle'), c('Oh.', 'slowblink')],
  ],
};

// Temuan: tiap unit yang tuntas meninggalkan secarik catatan di hutan (sebuah gagasan, bukan benda milik orang lain).
export const TEMUAN = {
  u1: { catatan: 'Belajar bersama orang, bukan hanya tentang mereka.', duet: [n('Ini tulisannya Ingold ya? "Bersama", bukan "tentang".', 'peek'), c('Beda satu kata, beda cara duduknya.', 'nod')] },
  u2: { catatan: 'Setiap kebudayaan punya sejarahnya sendiri. Bukan anak tangga.', duet: [n('Jadi nggak ada yang di anak tangga paling atas?', 'tilt'), c('Tidak ada tangganya, Dek. Itu kata Boas.', 'nod'), n('Terus aku manjat apa dong.', 'raspberry')] },
  u3: { catatan: 'Diam juga data. Boleh dicatat, tidak harus dibongkar.', duet: [c('Ada yang memilih tidak bercerita. Itu juga jawaban.', 'slowblink'), n('Aku kalau diam artinya makan.', 'wiggle')] },
  u4: { catatan: 'MK 35/2012: hutan adat bukan lagi hutan negara.', duet: [n('Satu kata dicoret, hutannya pindah alamat!', 'bounce'), c('Di kertas. Di lapangan masih panjang jalannya.', 'nod')] },
  u5: { catatan: 'Bagi banyak masyarakat adat, kata "riset" punya sejarah yang pahit.', duet: [c('Linda Tuhiwai Smith mengingatkan itu.', 'nod'), n('Berarti sebelum nanya, kita minta maaf dulu?', 'peek'), c('Sebelum bertanya, kita dengarkan dulu.', 'slowblink')] },
  u6: { catatan: 'Dunia tempat banyak dunia muat.', duet: [n('Duniaku ada di dalam daun bayam.', 'spin'), c('Dan masih muat di dunia ini. Itu maksudnya.', 'nod')] },
  u7: { catatan: 'Jamur matsutake tumbuh di hutan yang rusak.', duet: [n('Jadi yang rusak bisa ditumbuhi lagi?', 'peek'), c('Bukan pulih seperti semula. Tapi hidup, bersama yang lain.', 'slowblink')] },
  u8: { catatan: '"Perempuan dunia ketiga" bukan satu orang.', duet: [n('Mohanty galak ya. Aku suka.', 'raspberry'), c('Ia hanya minta kita menyebut nama, tempat, dan sejarahnya.', 'nod')] },
  u9: { catatan: 'Yang mengajar juga belajar. Yang belajar juga mengajar.', duet: [n('Berarti aku guru!', 'bounce'), c('Dan murid. Dua-duanya, kata Freire.', 'nod'), n('Aku ambil yang guru aja.', 'wiggle')] },
  u10: { catatan: 'Mengetahui lewat mendengar.', duet: [c('Steven Feld menyebutnya akustemologi.', 'whisper'), n('Ssst. Itu air terjunnya ngomong.', 'peek')] },
};

const pilih = a => a[Math.floor(Math.random() * a.length)];
let lalu = null;
/** ctx: { judul, ulang, jam } */
export function pilihDuet({ judul, ulang = 0, jam = new Date().getHours() } = {}) {
  const k = ['umum']; if (judul) k.push('selesai', 'selesai'); if (ulang) k.push('ulang'); if (jam >= 5 && jam < 9) k.push('pagi'); if (jam >= 19 || jam < 5) k.push('malam');
  const semua = k.flatMap(x => DUET[x]).filter(d => d !== lalu); lalu = pilih(semua);
  return lalu.map(([w, t, g]) => [w, t.replace('{judul}', judul || '').replace('{ulang}', ulang), g]);
}
